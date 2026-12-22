// Glenn Aerie's world: one great tableland that broke apart as it rose, drawn once in its own axes (x east,
// y up, z south; the cloud tops about -110) and turned into each hole's frame. The rock is one real 3D shape a piece and
// the ground on top of it is built on the very points the ball is played on; both are made light with distance for each
// hole ahead of time (tools/aerie/tableland/bake.py -> assets/aerie/). The sea of cloud is a photograph of a cloud that was
// worked out once (clouds.mjs), laid over its own height; everything sinks into it. Far pines are cards photographed
// from the near ones (aerie-plants.js, atlas.mjs). The same calls as canyon-world.js. Scanned rock: Poly Haven (CC0).
// Uses the global THREE.
import { pineGeo, bushGeo, vineGeo, geo } from './aerie-plants.js';
const AT = new URL('../../assets/aerie/', import.meta.url).href, LIN = THREE.LinearSRGBColorSpace, raw = hex => new THREE.Color().setHex(hex, LIN);
export const SUN = { az: 140.66, el: 38.0 };                 // the morning sun the baked shade was worked out for
export const BOX = 190;                                      // the sun's shadow box, half its width
const uTime = { value: 0 }, uSC = { value: new THREE.Vector3() }, uBaked = { value: 1 }, uRot = { value: new THREE.Matrix3() }, uDay = { value: new THREE.Vector3(1, 1, 1) }, uGrey = { value: 0 };
const CH = [];   // the hole's pieces of land, drawn nearest first so what stands behind costs little
let R0 = null, M = null, dome = null, SHARED = null, FR = null, current = 0;

/* ---------- files ---------- */
async function inflate(buf) {
  if (typeof DecompressionStream === 'function') return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const { gunzipSync } = await import('../../vendor/fflate/gunzip.js'); return gunzipSync(new Uint8Array(buf)).buffer;   // iPhones before iOS 16.4
}
async function bin(name) {
  const r = await fetch(AT + name); if (!r.ok) throw new Error(`${name}: ${r.status}`);
  const b = await inflate(await r.arrayBuffer()), n = new DataView(b).getUint32(0, true); return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), buf: b, at: 4 + n };
}
const view = (F, A, o, n) => new A(F.buf, F.at + o, n);
const BINS = new Map(), holeBin = n => { if (!BINS.has(n)) { const p = bin(`hole-${n}.bin`); p.catch(() => BINS.delete(n)); BINS.set(n, p); while (BINS.size > 3) BINS.delete(BINS.keys().next().value); } return BINS.get(n); };
const tex = (n, srgb, rep = true) => new Promise((ok, no) => new THREE.TextureLoader().load(`${AT}tex/${n}.webp`, t => { if (srgb) t.encoding = THREE.sRGBEncoding; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = !rep ? 2 : n === 'turf_d' ? 8 : 3; ok(t); }, undefined, no));
const dataTex = (d, w, h) => { const t = new THREE.DataTexture(d, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
function maskTex(F, m, layers) { const k = m.nx * m.ny, a = view(F, Uint8Array, m.o, k * layers), d = new Uint8Array(k * 4).fill(255); for (let c = 0; c < layers; c++) for (let i = 0; i < k; i++) d[i * 4 + c] = a[c * k + i]; return dataTex(d, m.nx, m.ny); }
const box4 = m => new THREE.Vector4(m.x0, m.y0, m.w, m.h);
const NAMES = ['m4_d', 'm4_n', 'cs_d', 'cs_n', 'm2_d', 'wr_d', 'turf_d', 'tuft', 'sky', 'pine', 'vine', 'puff', 'far', 'cloud', 'cloudh'], SRGB = new Set(['m4_d', 'cs_d', 'm2_d', 'wr_d', 'tuft', 'sky', 'pine', 'vine', 'far']), ONCE = new Set(['tuft', 'sky', 'pine', 'vine', 'puff', 'far']);
function shared() {
  return SHARED ||= (async () => {
    const [land, ...t] = await Promise.all([bin('land.bin'), ...NAMES.map(n => tex(n, SRGB.has(n), !ONCE.has(n)))]);
    const S = { land, L: land.head, T: Object.fromEntries(NAMES.map((n, i) => [n, t[i]])) }; S.g0 = maskTex(land, S.L.mask0, 4); S.g1 = maskTex(land, S.L.mask1, 4); for (const n of ['cloud', 'cloudh']) S.T[n].wrapS = S.T[n].wrapT = THREE.MirroredRepeatWrapping; materials(S); return S;
  })().catch(e => { SHARED = null; throw e; });
}
export const preload = n => Promise.all([shared(), holeBin(n)]);

/* ---------- materials ---------- */
const uMask = { value: null }, uMB = { value: new THREE.Vector4() }, uHL = { value: 0 };
// four sheets of soft noise in one picture, 64 lumps across; a look-up in place of a dozen
function noiseTex() {
  const n = 512, L = 64, d = new Uint8Array(n * n * 4); let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let c = 0; c < 4; c++) { const O = [[L, .55], [L * 2, .29], [L * 4, .16]].map(([m, w]) => { const a = new Float32Array(m * m); for (let i = 0; i < a.length; i++) a[i] = r(); return [m, w, a]; });
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; for (const [m, w, a] of O) { const fx = x / n * m, fy = y / n * m, i = Math.floor(fx), j = Math.floor(fy); let u = fx - i, q = fy - j; u = u * u * (3 - 2 * u); q = q * q * (3 - 2 * q); const A = a[j * m + i], B = a[j * m + (i + 1) % m], C = a[(j + 1) % m * m + i], D = a[(j + 1) % m * m + (i + 1) % m]; v += w * ((A * (1 - u) + B * u) * (1 - q) + (C * (1 - u) + D * u) * q); } d[(y * n + x) * 4 + c] = v * 255; } }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const NOISE = 'uniform sampler2D uF;uniform float uTime;uniform vec3 uDay;\n#define FB(p) texture2D(uF,(p)/64.)\n';
const SINK = 'vec3 sink(vec3 c,vec3 w){float k=smoothstep(-74.,-122.,w.y+18.*(FB(w.xz*.017+w.y*.006).r-.5));return mix(c,vec3(.80,.86,.95)*uDay,k*k*.97);}\n';   // everything goes down into the cloud
const FADE = '#include <fog_fragment>\ngl_FragColor.rgb=sink(gl_FragColor.rgb,vW);';
function materials(S) {
  const { T } = S, L = S.L, nT = noiseTex(), u = o => ({ value: o }), U0 = { uF: u(nT), uTime, uDay, uSC, uBaked, uRot };
  const common = (sh, frag) => {
    Object.assign(sh.uniforms, U0, { uM: uMask, uMB, uG0: u(S.g0), uG1: u(S.g1), uGB: u(box4(L.mask0)), uHL, uT: u(T.turf_d), u4: u(T.m4_d), u4n: u(T.m4_n), uc: u(T.cs_d), ucn: u(T.cs_n), u2: u(T.m2_d), uw: u(T.wr_d) });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC;varying vec4 vC;varying vec3 vW;varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aC;\n#ifdef USE_INSTANCING\nvW=(instanceMatrix*vec4(position,1.)).xyz;vWN=normalize(mat3(instanceMatrix)*normal);\n#else\nvW=position;vWN=normal;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uM,uG0,uG1,uT,u4,u4n,uc,ucn,u2,uw;uniform vec4 uMB,uGB;uniform mat3 uRot;uniform float uBaked,uHL;uniform vec3 uSC;varying vec4 vC;varying vec3 vW;varying vec3 vWN;float gAO=1.;vec3 gN=vec3(0.);\n' + NOISE + SINK).replace('#include <map_fragment>', frag)
      .replace('#include <normal_fragment_maps>', '{normal=normalize(normal+(viewMatrix*vec4(uRot*gN,0.)).xyz);}')
      .replace('#include <aomap_fragment>', `float ao=mix(.30,1.,vC.x)*gAO,inb=smoothstep(uSC.z,uSC.z-22.,length(vW.xz-uSC.xy)),bs=mix(1.,vC.y,uBaked);reflectedLight.directSpecular*=.22;
 reflectedLight.directDiffuse*=min(mix(bs,1.,inb),mix(1.,bs,smoothstep(-.05,-.25,vWN.y)))*mix(.72,1.,gAO);reflectedLight.indirectDiffuse*=ao*1.12;reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.090,.092,.100)*(1.-vC.x);reflectedLight.indirectSpecular*=ao;`)
      .replace('#include <fog_fragment>', FADE);
  };
  // pale sandstone: level beds of cream, amber and rose, the same on every piece (vC.w: how far this one has dropped), dark stains running down
  const rock = new THREE.MeshStandardMaterial({ roughness: .94, envMapIntensity: 0 });
  rock.onBeforeCompile = sh => common(sh, `
 vec3 wn=normalize(vWN);float dist=length(vViewPosition);vec3 an=pow(abs(wn),vec3(4.));an=max(an/(an.x+an.y+an.z)-.05,0.);an/=an.x+an.y+an.z;vec2 ux=vec2(vW.z,vW.y),uz=vec2(vW.x,vW.y),uy=vW.xz;
 #define T3(o,t,s) vec3 o=vec3(0.);if(an.x>0.)o+=texture2D(t,ux/s).rgb*an.x;if(an.z>0.)o+=texture2D(t,uz/s+.37).rgb*an.z;if(an.y>0.)o+=texture2D(t,uy/s).rgb*an.y;
 float h=mix(vW.x,vW.z,step(abs(wn.z),abs(wn.x)))+.35*(vW.x+vW.z),wall=smoothstep(.7,.3,abs(wn.y));vec4 f0=FB(vec2(h*.02,vW.y*.012)+3.),f1=FB(vec2(h*.05,vW.y*.03)+2.);
 float y=vW.y-(vC.w*255.-128.)*.5+1.6*(f0.r-.5);vec4 b1=FB(vec2(y*.115,5.5)),b2=FB(vec2(y*.31,9.5)),s1=FB(vec2(h*.26,vW.y*.014));
 T3(a,u4,vec2(17.,21.)) T3(b,uc,vec2(11.,12.)) float bed=b1.r*.62+b2.r*.38,La=dot(a,vec3(.35,.5,.15)),Lb=dot(b,vec3(.35,.5,.15));
 vec3 t=mix(vec3(La),a,.62)*vec3(1.03,1.,.95);vec3 warm=mix(vec3(.50,.30,.16),vec3(.60,.42,.25),f1.g)*(.35+2.4*Lb);
 t=mix(t,warm,smoothstep(.47,.60,bed)*.66*wall);t=mix(t,t*vec3(1.10,.80,.68),smoothstep(.54,.68,b1.g)*.7*wall);t=mix(t,vec3(.72,.66,.56)*(.5+.9*La),smoothstep(.58,.72,b2.b)*.55*wall);
 t*=mix(1.,.62,smoothstep(.10,.02,abs(fract(y*.21+.3*f1.b)-.5))*.6*wall*smoothstep(900.,200.,dist));
 if(dist<70.)t=mix(t,t*(.5+1.1*texture2D(u4,(abs(wn.x)>abs(wn.z)?ux:uz)/4.3).g),smoothstep(70.,8.,dist)*.55);
 t*=mix(vec3(1.),vec3(.36,.35,.36),smoothstep(.53,.68,s1.r)*smoothstep(.36,.55,f1.r)*.62*wall);
 float un=smoothstep(-.15,-.7,wn.y);if(un>.01){T3(e,u2,vec2(9.)) t=mix(t,e*vec3(.82,.84,.92)*.95,un*.62);}
 float moss=smoothstep(.50,.66,FB(vec2(h*.11,vW.y*.07)+17.).r)*smoothstep(-.1,.5,wn.y);t=mix(t,vec3(.055,.082,.022)*(.5+1.3*La),moss*.55);
 float ju=smoothstep(.30,.62,vC.z+.4*(FB(vW.xz*.22+vW.y*.2).g-.5));if(ju>.01){T3(e,uT,vec2(2.9)) vec3 jc=mix(vec3(.085,.115,.028),vec3(.15,.16,.050),FB(vW.xz*.11+vW.y*.09).b)*(.40+1.15*e.g);t=mix(t,jc,ju);}
 diffuseColor.rgb*=pow(max(t,vec3(0.)),vec3(1.10))*.92;gAO=mix(.70,1.,smoothstep(.08,.36,La));
 float nk=smoothstep(900.,60.,dist);if(nk>.02){float n2=.6*smoothstep(220.,90.,dist);if(an.x>0.){vec3 q=texture2D(u4n,ux/vec2(17.,21.)).xyz*2.-1.;if(n2>0.)q+=n2*(texture2D(ucn,ux/vec2(6.,6.5)).xyz*2.-1.);gN+=vec3(0.,q.y,q.x)*an.x;}if(an.z>0.){vec3 q=texture2D(u4n,uz/vec2(17.,21.)+.37).xyz*2.-1.;if(n2>0.)q+=n2*(texture2D(ucn,uz/vec2(6.,6.5)).xyz*2.-1.);gN+=vec3(q.x,q.y,0.)*an.z;}gN*=(1.2*nk+.1)*(1.-ju*.6);}`);
  // the tops: dry golden grass and jointed bare rock toward the edges, and the golf where the distances say
  const ground = new THREE.MeshStandardMaterial({ roughness: .96, envMapIntensity: 0 });
  ground.onBeforeCompile = sh => common(sh, `
 vec2 p=vec2(vW.x,-vW.z);float ly=floor(vC.w*2.+.5);vec4 m;vec2 q1=(p-uMB.xy)/uMB.zw,q2=(p-uGB.xy)/uGB.zw;
 if(ly>1.5)m=vec4(0.);else if(abs(ly-uHL)<.5&&q1.x>.004&&q1.x<.996&&q1.y>.004&&q1.y<.996)m=texture2D(uM,q1);else if(ly<.5)m=texture2D(uG0,q2);else m=texture2D(uG1,q2);
 m=(.5-m)*16.;float fF=m.r,fG=m.g,fB=m.b,fR=m.a,rim=vC.z*40.,dist=length(vViewPosition);vec4 n16=FB(p*.16),n13=FB(p*1.3);
 float n1=n16.r,n2=n13.r,aa=max(fwidth(p.x)+fwidth(p.y),.05)*.6,near1=smoothstep(60.,8.,dist),sl=1.-normalize(vWN).y,vn1=smoothstep(14.,2.,dist);
 float tA=texture2D(uT,p/1.7).g,tB=.5,tD=.5,tC=texture2D(uT,p/9.1).g;if(dist<62.)tB=texture2D(uT,p/.43+.3).g;if(dist<15.)tD=texture2D(uT,p/.21+.6).g;
 float blade=mix(1.,.30+tB*1.4,near1)*mix(1.,.40+tD*1.2,vn1)*mix(1.,.62+tA*.76,smoothstep(160.,20.,dist))*(.86+.28*tC);
 vec3 c=vec3(0.);float tEdge=min(min(fF-4.6,fG-5.),7.9)+4.4*(FB(p*.42).r-.5)+.9*(n2-.5),w=smoothstep(.55,-.55,tEdge);
 if(w<.99||fR<1.5){vec3 st=texture2D(u4,p/14.).rgb*.55+texture2D(uw,p/3.1).rgb*.45;st*=vec3(.95,.90,.80)*1.05;vec2 jq=vec2(p.x*.940+p.y*.342,-p.x*.139+p.y*.990)+5.*(FB(p*.05).rg-.5)+.9*(FB(p*.23).rg-.5),jc=abs(fract(jq/vec2(6.4,5.2))-.5);float jl=smoothstep(.46,.495,max(jc.x,jc.y))*smoothstep(260.,60.,dist);st*=1.-.42*jl*smoothstep(.40,.60,FB(p*.09+7.).r);
  vec4 nd=FB(p*.055+3.);vec3 dry=mix(vec3(.17,.175,.060),vec3(.255,.225,.095),nd.r)*(.42+1.15*tA)*mix(1.,.5+tB,near1);dry=mix(dry,vec3(.095,.125,.034)*(.45+1.1*tA),smoothstep(.45,.60,FB(p*.040+20.).g));
  float bare=smoothstep(.52,.62,.52*FB(p*.075+40.).b+.30*n2+.50*smoothstep(6.5,.6,rim)+.9*sl);c=mix(dry,st,bare);c=mix(c,dry*.62,jl*.12*(1.-bare));
  float rv=smoothstep(1.2,-.4,fR+.8*(n2-.5));c=mix(c,st*vec3(.62,.64,.62),rv*(1.-w));}
 vec3 rough=vec3(.074,.115,.023)*(.45+1.1*tA)*(.8+.45*n1)*mix(1.,.55+tB*.9,near1);rough=mix(rough,vec3(.17,.165,.055)*(.5+tA),smoothstep(.5,.68,FB(p*.23+5.).g)*.35);c=mix(c,rough,w);
 float mow=smoothstep(-.12,.12,sin((p.x*.86+p.y*.5)*3.14159/6.2)),mow2=smoothstep(-.1,.1,sin((p.x*-.7+p.y*.72)*3.14159/6.2));
 vec3 fair=mix(vec3(.056,.122,.020),vec3(.084,.168,.028),mow)*mix(.96,1.04,mow2)*blade*(.90+.2*n1);
 vec3 grn=mix(vec3(.092,.188,.036),vec3(.106,.208,.042),smoothstep(-.1,.1,sin(p.x*3.14159/1.5)))*(.93+.14*tA)*mix(1.,.62+tB*.76,near1)*mix(1.,.50+tD*1.0,vn1);
 float cut=smoothstep(aa,-aa,fF);c=mix(c,fair,cut);c*=1.-.30*smoothstep(.55,0.,abs(fF-.28))*(1.-cut)*w;float ap=smoothstep(aa,-aa,fG-2.6);c=mix(c,vec3(.086,.158,.024)*blade,ap);float gr=smoothstep(aa,-aa,fG);c=mix(c,grn,gr);c*=1.-.18*smoothstep(.3,0.,abs(fG-.12));
 float bk=0.;if(fB<.8){bk=smoothstep(aa,-aa,fB);float bl=dot(texture2D(uw,p/2.3).rgb,vec3(.4));vec3 sb=vec3(.80,.72,.58)*(.86+.35*bl)*(.95+.07*sin((p.x*.6+p.y)*16.)*near1);c=mix(c,vec3(.024,.044,.009),smoothstep(.62,.12,fB)*(1.-bk)*.85);c=mix(c,sb,bk);gAO*=mix(1.,.5,smoothstep(-.9,.05,fB)*bk);}
 diffuseColor.rgb*=c;vec3 k=(vec3(tA,tB,0.)-.5)*vec3(.55,.55,0.)*near1*(1.-.8*gr)*(1.-bk);gN=vec3(k.x,0.,-k.y)*.62;`);
  // the photographed sky, going into the haze low down
  dome = new THREE.Mesh(new THREE.SphereGeometry(9000, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { t: { value: T.sky }, uDay, grey: uGrey }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D t;uniform vec3 uDay;uniform float grey;varying vec3 d;void main(){vec3 n=normalize(d);float u=fract(atan(n.x,-n.z)/6.28318+.205),v=acos(clamp(n.y,-1.,1.))/3.14159*2048./1100.;vec4 q=textureGrad(t,vec2(u,1.-min(v,.90)),vec2(.0004,0.),vec2(0.,.0009));vec3 c=q.rgb;float g=dot(c,vec3(.3,.6,.1));c=mix(vec3(g),c,1.10)*vec3(.92,1.03,1.05);c=mix(c,vec3(.55+.25*g),grey);c=pow(clamp(c,0.,1.),vec3(1./2.2));c=mix(c,vec3(.87,.924,.977),smoothstep(.16,-.02,n.y)*.90);gl_FragColor=vec4(c*uDay,1.);}' }));
  dome.renderOrder = -5; dome.frustumCulled = false; dome.geometry.userData.keep = true;
  // the sea of cloud, seen from above
  const cloud = new THREE.ShaderMaterial({ toneMapped: false, fog: false, uniforms: { t: u(T.cloud), th: u(T.cloudh), uDay, uRot, uC: { value: new THREE.Vector3() }, uE: { value: new THREE.Vector3() } }, vertexShader: 'uniform sampler2D th;varying vec3 vW;varying vec2 vQ;void main(){vec3 p=position;vQ=vec2(p.x+640.,p.z+2160.)/2800.;p.y=-158.+texture2D(th,vQ).r*180.-30.;vW=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader: 'uniform sampler2D t;uniform vec3 uDay,uE;varying vec3 vW;varying vec2 vQ;void main(){float D=length(vW-uE);vec3 c=texture2D(t,vQ,-.5).rgb;c=mix(c,vec3(.74,.84,.95),smoothstep(700.,5200.,D)*.93);gl_FragColor=vec4(c*uDay,1.);}' });
  // leaves lit by the way they face, dark inside, a little sun coming through
  const leafy = (map, o = {}) => { const m = new THREE.MeshStandardMaterial({ map, alphaTest: .40, side: THREE.DoubleSide, roughness: .85, envMapIntensity: 0, ...o }); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U0);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float sh;attribute vec2 lit;varying float vS;varying vec2 vL;varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=sh;vL=lit;vW=(instanceMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS;varying vec2 vL;varying vec3 vW;uniform vec3 uSC;uniform float uBaked;\n' + NOISE + SINK).replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;').replace('#include <aomap_fragment>', 'float inb=smoothstep(uSC.z,uSC.z-22.,length(vW.xz-uSC.xy)),bs=mix(mix(1.,vL.y,uBaked),1.,inb);reflectedLight.directSpecular*=0.;reflectedLight.directDiffuse*=vS*bs;reflectedLight.indirectDiffuse*=vS*(.35+.85*vL.x);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.14,.15,.03)*bs*vS*uBaked;').replace('#include <fog_fragment>', FADE); }; return m; };
  // a far pine: one card that turns to the camera, with the picture taken nearest to the height you see it from
  const far = new THREE.MeshStandardMaterial({ map: T.far, alphaTest: .45, roughness: 1, envMapIntensity: 0, color: new THREE.Color(.78, .92, .64) });
  far.onBeforeCompile = sh => { Object.assign(sh.uniforms, U0, { uSCv: uSC });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 lit;uniform vec3 uSCv;varying vec3 vL;varying vec2 vK;varying vec3 vUp;varying vec3 vW;').replace('#include <uv_vertex>', '')
      .replace('#include <begin_vertex>', 'float s0=length(instanceMatrix[0].xyz);vec3 transformed=vec3(0.,.53,0.);vK=position.xy;vW=(instanceMatrix*vec4(transformed,1.)).xyz;')
      .replace('#include <project_vertex>', `vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(transformed,1.);vUp=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz);float hs=.62*s0,ds=length(mvPosition.xyz),el=dot(vUp,-mvPosition.xyz/ds),row=el<.30?0.:el<.72?1.:2.;
 vUv=vec2((floor(lit.z*255.+.5)+.5+position.x*.497)/3.,(2.-row+.5+position.y*.497)/3.);vL=vec3(lit.xy,length((instanceMatrix*vec4(0.,0.,0.,1.)).xz-uSCv.xy)<uSCv.z-12.?1.:0.);mvPosition.xyz*=1.-min(.5,hs*.45/ds);mvPosition.xy+=position.xy*hs;gl_Position=projectionMatrix*mvPosition;`).replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=vec3(0.,0.,1.);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;varying vec2 vK;varying vec3 vUp;varying vec3 vW;uniform float uBaked;\n' + NOISE + SINK).replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vec3(vK*.6,.55)+vUp*.8);vec3 geometryNormal=normal;')
      .replace('#include <aomap_fragment>', 'float bs=mix(mix(1.,vL.y,uBaked),1.,vL.z);reflectedLight.directSpecular*=0.;reflectedLight.directDiffuse*=bs;reflectedLight.indirectDiffuse*=(.4+.8*vL.x);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.14,.15,.03)*bs*uBaked;').replace('#include <fog_fragment>', FADE); };
  const depth = map => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .4, side: THREE.DoubleSide });
  const tuft = new THREE.MeshStandardMaterial({ map: T.tuft, alphaTest: .35, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0, color: raw(0xb9b878) }); tuft.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;').replace('#include <aomap_fragment>', 'reflectedLight.directSpecular*=0.;'); };
  // the river in its straight joints, and the falls off every edge it meets
  const river = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .12, envMapIntensity: 0, side: THREE.DoubleSide, transparent: true, opacity: .88 });
  river.onBeforeCompile = sh => { Object.assign(sh.uniforms, U0); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform mat3 uRot;\n' + NOISE)
    .replace('#include <map_fragment>', 'float r1=FB(vW.xz*.22+uTime*.05).r,r2=FB(vW.xz*vec2(.9,.6)-uTime*.4).g;diffuseColor.rgb=mix(vec3(.055,.135,.135),vec3(.13,.27,.27),r1);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.87,.90),smoothstep(.56,.72,r2*.6+r1*.45)*.8);').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(uRot*vec3((r1-.5)*.16,0.,(r2-.5)*.16),0.)).xyz);'); };
  const fall = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false, uniforms: { uF: u(nT), uTime, uDay }, vertexShader: 'attribute vec2 st;varying vec2 v;varying float vY;void main(){v=st;vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: NOISE + 'varying vec2 v;varying float vY;void main(){float y=v.y-uTime*13.;float a=FB(vec2(v.x*1.5,y*.05)).r,b=FB(vec2(v.x*5.,y*.10+a*2.)).g,c=FB(vec2(v.x*13.,y*.22)).b;float s=.40*a+.36*b+.24*c,e=fract(v.x);float al=smoothstep(.30,.58,s)*.9*smoothstep(-128.,-104.,vY);gl_FragColor=vec4(mix(vec3(.70,.80,.90),vec3(1.),smoothstep(.38,.62,s))*uDay,clamp(al,0.,.95));}' });
  // soft cloud: wisps between the pieces, and the spray at the foot of a fall
  const wisp = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, uniforms: { t: u(T.puff), uTime, uDay }, vertexShader: 'attribute vec4 o;attribute vec3 k;uniform float uTime;varying vec2 vU;varying float vF;void main(){vec3 p=o.xyz;p.x+=k.y*sin(uTime*.012+k.x*9.)*26.;vec4 c=modelViewMatrix*vec4(p,1.);vF=mix(1.,smoothstep(70.,220.,-c.z),k.y)*k.z;c.xy+=position.xy*vec2(1.+.7*k.y,1.)*o.w;vU=(vec2(mod(k.x,2.),floor(k.x/2.))+uv)*.5;gl_Position=projectionMatrix*c;}', fragmentShader: 'uniform sampler2D t;uniform vec3 uDay;varying vec2 vU;varying float vF;void main(){vec4 c=texture2D(t,vU);gl_FragColor=vec4(pow(c.rgb,vec3(1./2.2))*uDay,c.a*vF);}' });
  T.puff.encoding = THREE.LinearEncoding;
  M = { rock, ground, cloud, leaf: leafy(T.pine, { color: new THREE.Color(.86, 1., .68) }), leafD: depth(T.pine), bush: leafy(T.pine, { color: 0xd8d49c }), vine: leafy(T.vine, { color: 0xe6e6c0 }), bark: new THREE.MeshStandardMaterial({ color: 0x5b4030, roughness: 1, envMapIntensity: 0 }), far, tuft, river, fall, wisp, plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, envMapIntensity: 0, side: THREE.DoubleSide }) };
}

/* ---------- geometry from the files ---------- */
function unpack(F, c) {   // baked in x, y north, up; drawn in x, up, z south
  const n = c.nv, q = view(F, Uint16Array, c.v, n * 3), nq = view(F, Int8Array, c.n, n * 3), a = view(F, Uint8Array, c.c, n * 4), P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4);
  let x = 0, y = 0, z = 0; for (let i = 0; i < n; i++) { x = (x + q[i]) & 65535; y = (y + q[n + i]) & 65535; z = (z + q[2 * n + i]) & 65535; P[i * 3] = c.p[0] + x * .02; P[i * 3 + 1] = c.p[2] + z * .02; P[i * 3 + 2] = -(c.p[1] + y * .02); N[i * 4] = nq[i]; N[i * 4 + 1] = nq[2 * n + i]; N[i * 4 + 2] = -nq[n + i]; for (let k = 0; k < 4; k++) C[i * 4 + k] = a[k * n + i]; }
  const d = view(F, c.w ? Uint32Array : Uint16Array, c.i, c.ni), I = n > 65535 ? new Uint32Array(c.ni) : new Uint16Array(c.ni); let hi = 0; for (let i = 0; i < c.ni; i++) { const v = hi - d[i]; I[i] = v; if (v === hi) hi++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(C, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
const D0 = new THREE.Object3D(), inst = (g, m, n, name) => { const q = new THREE.InstancedMesh(g, m, n); q.name = name; q.frustumCulled = false; return q; };
let FARG = null, SHAPES = null;
function isles(S, group) {   // more of the same tableland, small on the horizon
  FARG ||= S.L.far.map(c => { const g = unpack(S.land, c); g.userData.keep = true; return g; });
  FARG.forEach((g, k) => { const L = S.L.isles.filter(f => f[0] === k); if (!L.length) return; const q = inst(g, M.rock, L.length, 'isle'); L.forEach((f, j) => { D0.position.set(f[1], f[3], f[2]); D0.rotation.set(0, f[5], 0); D0.scale.set(f[4], f[4] * f[6], f[4]); D0.updateMatrix(); q.setMatrixAt(j, D0.matrix); }); group.add(q); });
}
const quadGeo = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 1, 2, 2, 1, 3]); return g; };
const bill = (u0, u1) => { const P = [], V = [], N = [], I = []; for (let k = 0; k < 2; k++) { const a = k / 2 * Math.PI, c = Math.cos(a) * .75, s = Math.sin(a) * .75, b = P.length / 3; P.push(-c, 0, -s, c, 0, s, -c, 1, -s, c, 1, s); V.push(u0, 0, u1, 0, u0, .99, u1, .99); for (let q = 0; q < 4; q++) N.push(0, 1, 0); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.userData.keep = true; return g; };
function plant(F, group, coarse) {
  SHAPES ||= { pine: [0, 1, 2].map(pineGeo), bush: bushGeo(), vine: vineGeo(), tuft: [0, 1, 2, 3].map(k => bill(k / 4 + .002, k / 4 + .248)) };
  const rows = k => { const Q = F.head.props[k], n = Q.n, q = view(F, Uint16Array, Q.o, n * 7); return Array.from({ length: n }, (_, i) => ({ x: Q.p[0] + q[i] / 20, y: Q.p[1] + q[n + i] / 50, z: -(Q.p[2] + q[2 * n + i] / 20), s: q[3 * n + i] / 1000, r: q[4 * n + i] / 1000, k: q[5 * n + i], a: q[6 * n + i] >> 8, u: q[6 * n + i] & 255 })); };
  const some = (g0, m, L, name, set, o = {}) => { if (!L.length) return; const g = g0.clone(), lt = new Uint8Array(L.length * 2), q = inst(g, m, L.length, name); L.forEach((p, i) => { set(p, i); D0.updateMatrix(); q.setMatrixAt(i, D0.matrix); lt[i * 2] = p.a; lt[i * 2 + 1] = p.u; }); g.setAttribute('lit', new THREE.InstancedBufferAttribute(lt, 2, true)); g.userData.keep = false; q.castShadow = !!o.cast; q.receiveShadow = true; if (o.depth) q.customDepthMaterial = o.depth; group.add(q); };
  const pset = p => { D0.position.set(p.x, p.y - .15, p.z); D0.rotation.set(0, p.r, 0); D0.scale.set(p.s * 1.15, p.s, p.s * 1.15); }, T1 = rows('tree');
  SHAPES.pine.forEach((g, k) => { const L = T1.filter(p => p.k === k); some(g.leaf, M.leaf, L, 'pine', pset, { cast: 1, depth: M.leafD }); some(g.trunk, M.bark, L, 'trunk', pset, { cast: 1 }); });
  { const A = rows('far'); if (A.length) { const g = quadGeo(), l = new Uint8Array(A.length * 4), q = inst(g, M.far, A.length, 'far'); A.forEach((p, i) => { D0.position.set(p.x, p.y - .15, p.z); D0.rotation.set(0, 0, 0); D0.scale.setScalar(p.s * 1.05); D0.updateMatrix(); q.setMatrixAt(i, D0.matrix); l.set([p.a, p.u, p.k, 255], i * 4); }); g.setAttribute('lit', new THREE.InstancedBufferAttribute(l, 4, true)); q.receiveShadow = true; group.add(q); } }
  some(SHAPES.bush, M.bush, rows('shrub'), 'bush', p => { D0.position.set(p.x, p.y - .1, p.z); D0.rotation.set(0, p.r, 0); D0.scale.set(p.s, p.s * .75, p.s); });
  some(SHAPES.vine, M.vine, rows('vine'), 'vine', p => { D0.position.set(p.x, p.y, p.z); D0.rotation.set(0, p.r, 0); D0.scale.set(2 + p.k * .35, p.s, 1); });
  const G = rows('tuft').filter((_, i) => !coarse || i % 3); SHAPES.tuft.forEach((g, k) => { const L = G.filter(p => p.k === k); if (!L.length) return; const q = inst(g, M.tuft, L.length, 'tuft'), c = new THREE.Color(); L.forEach((p, i) => { D0.position.set(p.x, p.y, p.z); D0.rotation.set(0, p.r, 0); D0.scale.setScalar(p.s * .75); D0.updateMatrix(); q.setMatrixAt(i, D0.matrix); q.setColorAt(i, c.setScalar(.45 + .55 * (p.a * .75 + p.u * .25) / 255)); }); q.receiveShadow = true; group.add(q); });
}
function water(S, group) {
  const ribbon = (P, w) => { const p = [], n = [], I = []; P.forEach((a, i) => { const b = P[Math.max(0, i - 1)], c = P[Math.min(P.length - 1, i + 1)], dx = c[0] - b[0], dy = c[1] - b[1], l = Math.hypot(dx, dy) || 1; for (const s of [-1, 1]) { p.push(a[0] - dy / l * w * s, a[2], -(a[1] + dx / l * w * s)); n.push(0, 1, 0); } if (i) I.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2, i * 2 + 1, i * 2 - 1); }); return [p, n, I]; };
  const P = [], N = [], I = [], add = ([p, n, q]) => { const b = P.length / 3; P.push(...p); N.push(...n); I.push(...q.map(v => v + b)); }; S.L.water.forEach(w => add(ribbon(w.p, w.w)));
  { const g = new THREE.ShapeGeometry(new THREE.Shape(S.L.pool.p.map(p => new THREE.Vector2(p[0], p[1])))).rotateX(-Math.PI / 2).translate(0, S.L.pool.z, 0); add([[...g.attributes.position.array], [...g.attributes.normal.array], [...g.index.array]]); g.dispose(); }
  const put = (g, m, n, o) => { g.userData.keep = false; const q = new THREE.Mesh(g, m); q.name = n; q.renderOrder = o; q.frustumCulled = false; group.add(q); return q; }; put(geo(P, N, null, null, I), M.river, 'river', 1).receiveShadow = true;
  const p = [], t = [], n = [], q = [], W = []; let s = 9; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
  S.L.falls.forEach(f => { const wd = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), H = f.z0 - f.z1; for (let k = 0; k < 2; k++) { const b = p.length / 3; for (let i = 0; i <= 18; i++) { const u = i / 18, y = H * u, out = i ? 1.2 + k * .9 + Math.sqrt(y) * .62 : -1.5, sp = 1 + .0022 * y; for (const e of [0, .12, .88, 1]) { const c = (e - .5) * sp + .5; p.push(f.a[0] + (f.b[0] - f.a[0]) * c + f.d[0] * out, f.z0 - y + (i ? 0 : .05), -(f.a[1] + (f.b[1] - f.a[1]) * c + f.d[1] * out)); t.push(e * wd / 4 + k * 7.3, y); n.push(0, 0, 1); } if (i) for (let e = 0; e < 3; e++) { const a = b + i * 4 - 4 + e; q.push(a, a + 1, a + 4, a + 4, a + 1, a + 5); } } }
    const m = f.z1 > -100 ? (wd > 15 ? 14 : 5) : 7, ez = Math.max(f.z1, -118); for (let i = 0; i < m; i++) { const u = rn(); W.push([f.a[0] + (f.b[0] - f.a[0]) * u + f.d[0] * (3 + Math.sqrt(H) * .6) + (rn() - .5) * wd * .5, ez + rn() * wd * .3, -(f.a[1] + (f.b[1] - f.a[1]) * u + f.d[1] * (3 + Math.sqrt(H) * .6)) + (rn() - .5) * wd * .5, wd * (.45 + .6 * rn()), 0, 0, .32]); } });
  const g = geo(p, n, null, null, q); g.setAttribute('st', new THREE.Float32BufferAttribute(t, 2)); put(g, M.fall, 'falls', 4);
  for (let i = 0; i < 110; i++) { const far = i > 62, a = rn() * 6.283, r = far ? 900 + rn() * 2200 : Math.sqrt(rn()) * 980; W.push([760 + r * Math.cos(a), far ? -110 + rn() * 70 : -124 + rn() * rn() * 52, -(760 + r * Math.sin(a)), far ? 200 + rn() * 320 : 70 + rn() * 110, Math.floor(rn() * 4), 1, .6]); }
  const e = new THREE.PlaneGeometry(1, 1), G = new THREE.InstancedBufferGeometry(); G.index = e.index; G.setAttribute('position', e.attributes.position); G.setAttribute('uv', e.attributes.uv); G.setAttribute('o', new THREE.InstancedBufferAttribute(new Float32Array(W.flatMap(w => w.slice(0, 4))), 4)); G.setAttribute('k', new THREE.InstancedBufferAttribute(new Float32Array(W.flatMap(w => w.slice(4))), 3)); G.instanceCount = W.length; put(G, M.wisp, 'mist', 6);
}
function clouds(X, Z, group) {   // rings round the hole, finer near it, out to the haze
  const nr = 90, na = 150, P = [], N = [], I = []; for (let j = 0; j <= nr; j++) { const t = j / nr, r = 4 + 1350 * t + 8000 * t * t * t * t; for (let i = 0; i <= na; i++) { const a = i / na * 6.28318; P.push(X + r * Math.cos(a), 0, Z + r * Math.sin(a)); N.push(0, 1, 0); if (j && i) { const c = j * (na + 1) + i, b = c - na - 1; I.push(b - 1, b, c - 1, c - 1, b, c); } } }
  const g = geo(P, N, null, null, I); g.userData.keep = false; const q = new THREE.Mesh(g, M.cloud); q.name = 'cloud'; q.frustumCulled = false; const inv = new THREE.Matrix4(); q.onBeforeRender = (r, s, cam) => { inv.copy(q.matrixWorld).invert(); M.cloud.uniforms.uE.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv); M.cloud.uniformsNeedUpdate = true; }; group.add(q);
}
// the clubhouse on the mountain, the balloon, the other greens' flags: one mesh, painted
function built(S, h, group) {
  const P = [], N = [], C = [], I = [], c = new THREE.Color(), v = new THREE.Vector3(), nm = new THREE.Matrix3();
  const add = (g, m, hex) => { const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal, q = g.index; nm.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.setHex(typeof hex === 'function' ? hex(v) : hex); v.applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); } for (let i = 0; i < q.count; i++) I.push(b + q.getX(i)); g.dispose(); };
  const at = (x, y, z, ry = 0, rz = 0) => { D0.position.set(x, y, z); D0.rotation.set(0, ry, rz); D0.scale.setScalar(1); D0.updateMatrix(); return D0.matrix.clone(); }, bx = (G, w, y, d, x, Y, z, hex, rz = 0) => add(new THREE.BoxGeometry(w, y, d), G.clone().multiply(at(x, Y, z, 0, rz)), hex);
  { const [x, y, z] = S.L.house, G = at(x, y, z, .35), st = 0xb9a383, wd = 0x7a5238, rf = 0x5a564e, gl = 0x3c4a50; bx(G, 34, 1.2, 20, 0, .2, 0, st); bx(G, 22, 5, 9, -3, 3.2, -2, gl); for (let i = 0; i < 8; i++) bx(G, .5, 5, .7, -13.6 + i * 3.03, 3.2, 2.8, wd); bx(G, 28, .7, 15, -3, 6.2, -1, rf, .05); bx(G, 7, 10, 8, 12, 5, -4, st); bx(G, 9, .6, 10, 12, 10.4, -4, rf, -.06); bx(G, 12, 3.6, 7, 5, 8.6, -3.5, gl); bx(G, 15, .6, 11, 4, 10.8, -3, rf, .05); }
  { const p = []; for (let i = 0; i <= 20; i++) { const t = i / 20, a = t * Math.PI * .86; p.push(new THREE.Vector2(Math.max(.9, 11 * Math.sin(a) * (t > .6 ? 1 - .55 * Math.pow((t - .6) / .4, 1.5) : 1)), 13 * Math.cos(a))); } const G = at(...S.L.balloon); add(new THREE.LatheGeometry(p, 48), G, q => [0xd9542b, 0xf3ead6, 0x1f4f86, 0xf3ead6][Math.floor((Math.atan2(q.z, q.x) + Math.PI) / 6.2832 * 15.99) % 4]); bx(G, 2.6, 2, 2.6, 0, -18, 0, 0x7a5230); for (const a of [-1, 1]) for (const s of [-1, 1]) bx(G, .07, 7, .07, a * 1.3, -14, s * 1.3, 0x333333); }
  const I0 = new THREE.Matrix4(); S.L.greens.forEach((g, i) => { if (i === h.n - 1) return; add(new THREE.CylinderGeometry(.05, .05, 2.4, 5), I0.clone().makeTranslation(g[0], g[1] + 1.2, g[2]), 0xf6f2e6); bx(I0, 1, .6, .05, g[0] + .5, g[1] + 2.1, g[2], 0xe8451f); });
  const g = geo(P, N, null, null, I); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.userData.keep = false; const m = new THREE.Mesh(g, M.plain); m.castShadow = m.receiveShadow = true; m.name = 'built'; group.add(m);
}

/* ---------- the hole ---------- */
export function buildCanyon(h, T, { group, coarse, renderer, onReady }) {   // the name main.js calls on the land-first courses
  R0 = renderer; const id = ++current, a = h.frame.heading * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), X0 = h.frame.x, Z0 = -h.frame.y, base = h.frame.base;
  const fr = { base, to: (X, Z) => { const x = X - X0, z = Z - Z0; return [x * c + z * s, -x * s + z * c]; }, from: (x, z) => [X0 + x * c - z * s, Z0 + x * s + z * c] };
  const world = new THREE.Group(); world.name = 'aerie'; world.rotation.y = a; { const [ox, oz] = fr.to(0, 0); world.position.set(ox, -base, oz); } group.add(world);
  world.updateMatrixWorld(true); uRot.value.set(c, 0, s, 0, 1, 0, -s, 0, c); FR = fr; SH.at = null;
  const ready = preload(h.n).then(([S, F]) => {
    if (id !== current) return;
    uMask.value?.dispose(); uMask.value = maskTex(F, F.head.mask, 4); uMB.value = box4(F.head.mask); uHL.value = F.head.L;
    CH.length = 0; for (const k of F.head.mesh) { const q = new THREE.Mesh(unpack(F, k), k.k === 'rock' ? M.rock : M.ground); q.name = k.k; q.castShadow = q.receiveShadow = true; world.add(q); q.geometry.computeBoundingSphere(); CH.push(q); }
    isles(S, world); plant(F, world, coarse); water(S, world); built(S, h, world); clouds(X0, Z0, world); world.updateMatrixWorld(true); SH.at = null;
    if (dome) { dome.rotation.y = a; group.parent?.add(dome); }
    window.__canyonReady = h.n; onReady?.(); setTimeout(() => { if (id === current) holeBin(h.n % 9 + 1).catch(() => {}); }, 4000);
  }).catch(e => { console.error('aerie', e); window.__canyonReady = -1; onReady?.(e); });
  window.__canyonReady = 0;
  return { trees: [], ready, anims: [(dt, clock) => { uTime.value = clock; }] };
}
const SH = { at: null };
// the sun's shadow: drawn when the ball has moved on, not every frame (nothing on the land moves)
export function shade(renderer, sun, focus, sunDir) {
  if (!FR) return; const g = SH.at; if (g && Math.hypot(g.x - focus.x, g.z - focus.z) < 35 && g.sun.distanceToSquared(sunDir) < 1e-6) return;
  SH.at = { x: focus.x, z: focus.z, sun: sunDir.clone() }; sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(sunDir, 700); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
  const [X, Z] = FR.from(focus.x, focus.z); uSC.value.set(X, Z, BOX - 6); for (const q of CH) { const b = q.geometry.boundingSphere; q.renderOrder = Math.min(.9, Math.max(.001, (Math.hypot(b.center.x - X, b.center.z - Z) - b.radius * .5) / 4000)); } renderer.shadowMap.needsUpdate = true;
}
const DAY = { golden: [1.02, .84, .70], night: [.075, .10, .17] };
export function sky(time, weather) {   // the photographed sky and the cloud as they are in the morning, tinted for the rest
  uBaked.value = time === 'morning' ? 1 : 0; uGrey.value = weather === 'overcast' ? .9 : weather === 'haze' ? .35 : 0; const k = weather === 'overcast' ? .78 : 1; uDay.value.set(...(DAY[time] || [1, 1, 1])).multiplyScalar(k); if (dome) dome.visible = true;
}

/* ---------- the map and the lies ---------- */
const reg = (h, x, z) => { const D = h.field; if (!D.mDec) D.mDec = Uint8Array.from(atob(D.m), c => c.charCodeAt(0)); return D.mDec[Math.max(0, Math.min(D.nz - 1, Math.round((z - D.z0) / D.cell))) * D.nx + Math.max(0, Math.min(D.nx - 1, Math.round((x - D.x0) / D.cell)))]; };
export function mapPaint(T, h) {
  const C = { desert: '#b3a677', rough: '#5d7d38', firstcut: '#67893d', fairway: '#74a848', fringe: '#7cb24b', green: '#97d163', tee: '#8bbb58', sand: '#fff3d0', water: '#3f93a6', void: '#8b7b66' };
  return (x, z) => (T.groundAt(x, z) === null ? '#dfe9f4' : C[T.surfaceAt(x, z)] || C.rough);
}
export const lieName = (h, x, z) => (reg(h, x, z) === 2 ? 'Bare rock' : 'Dry grass');
