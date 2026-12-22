// Emerald Bay Karst's world: one drowned limestone tableland, drawn once in its own axes (x east, y up from low water,
// z south) and turned into each hole's frame. The rock is one real 3D shape (caves, a window, shafts, undercut stacks),
// made light with distance for each hole ahead of time (tools/emeraldbay/karst/bake.py -> assets/karst/); the hole's own
// ground is built here from the field the ball is played on; the sea is a single sheet that works out what the bed under
// it looks like. Far trees are cards photographed from the near ones (karst-plants.js, atlas.mjs). Same way of working
// as canyon-world.js, and the same calls. Scanned rock, sand and coral: Poly Haven (CC0). Uses the global THREE.
import { crownGeo, palmGeo, stalGeo, TINT } from './karst-plants.js';
const AT = new URL('../../assets/karst/', import.meta.url).href, LIN = THREE.LinearSRGBColorSpace, raw = hex => new THREE.Color().setHex(hex, LIN);
export const SUN = { az: 137.9, el: 45.5 };                  // the late-morning sun the baked shade was worked out for
export const BOX = 190;                                      // the sun's shadow box, half its width
const uTime = { value: 0 }, uSC = { value: new THREE.Vector3() }, uBaked = { value: 1 }, uRot = { value: new THREE.Matrix3() }, uSea = { value: .35 }, uDay = { value: 1 };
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
const tex = (n, srgb, rep = true) => new Promise((ok, no) => new THREE.TextureLoader().load(`${AT}tex/${n}.webp`, t => { if (srgb) t.encoding = THREE.sRGBEncoding; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = rep ? 8 : 2; ok(t); }, undefined, no));
const dataTex = (d, w, h) => { const t = new THREE.DataTexture(d, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
function maskTex(F, m, layers) { const k = m.nx * m.ny, a = view(F, Uint8Array, m.o, k * layers), d = new Uint8Array(k * 4).fill(255); for (let c = 0; c < layers; c++) for (let i = 0; i < k; i++) d[i * 4 + c] = a[c * k + i]; return dataTex(d, m.nx, m.ny); }
function bedTex(F, m) {   // the height of the sea bed, as half floats
  const q = view(F, Int16Array, m.o, m.nx * m.ny), d = new Uint16Array(q.length); for (let j = 0, p = 0; j < m.ny; j++) { let v = 0; for (let i = 0; i < m.nx; i++, p++) { v = (v + q[p]) << 16 >> 16; d[p] = THREE.DataUtils.toHalfFloat(v / 100); } }
  const t = new THREE.DataTexture(d, m.nx, m.ny, THREE.RedFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
const box4 = m => new THREE.Vector4(m.x0, m.y0, m.w, m.h);
function shared() {
  return SHARED ||= (async () => {
    const N = ['rock_d', 'rock_n', 'rock2_d', 'sand_d', 'sand_n', 'coral_d', 'turf_d', 'leaf', 'frond', 'tuft', 'far', 'sky'], S1 = new Set(['rock_d', 'rock2_d', 'sand_d', 'coral_d', 'leaf', 'frond', 'tuft', 'far', 'sky']);
    const [land, ...t] = await Promise.all([bin('land.bin'), ...N.map(n => tex(n, S1.has(n), !['leaf', 'frond', 'tuft', 'far', 'sky'].includes(n)))]);
    const S = { land, L: land.head, T: Object.fromEntries(N.map((n, i) => [n, t[i]])) }; S.gmask = maskTex(land, S.L.mask, 4); S.gbed = bedTex(land, S.L.bed); materials(S); return S;
  })().catch(e => { SHARED = null; throw e; });
}
export const preload = n => Promise.all([shared(), holeBin(n)]);

/* ---------- materials ---------- */
const uMask = { value: null }, uMB = { value: new THREE.Vector4() }, uBed = { value: null }, uBB = { value: new THREE.Vector4() }, U = { tint: { value: new THREE.Color(1, 1, 1) }, grey: { value: 0 } };
// four sheets of soft noise in one picture, 64 lumps across; a look-up in place of a dozen
function noiseTex() {
  const n = 512, L = 64, d = new Uint8Array(n * n * 4); let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let c = 0; c < 4; c++) { const O = [[L, .55], [L * 2, .29], [L * 4, .16]].map(([m, w]) => { const a = new Float32Array(m * m); for (let i = 0; i < a.length; i++) a[i] = r(); return [m, w, a]; });
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; for (const [m, w, a] of O) { const fx = x / n * m, fy = y / n * m, i = Math.floor(fx), j = Math.floor(fy); let u = fx - i, q = fy - j; u = u * u * (3 - 2 * u); q = q * q * (3 - 2 * q); const A = a[j * m + i], B = a[j * m + (i + 1) % m], C = a[(j + 1) % m * m + i], D = a[(j + 1) % m * m + (i + 1) % m]; v += w * ((A * (1 - u) + B * u) * (1 - q) + (C * (1 - u) + D * u) * q); } d[(y * n + x) * 4 + c] = v * 255; } }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const NOISE = 'uniform sampler2D uF;uniform float uSea,uTime;\n#define FB(p) texture2D(uF,(p)/64.)\n';
// what lies under the sea at p: white sand, dark reef, the net of light the ripples throw; then the water over it
const SEABED = `uniform sampler2D uB,uCo;
vec3 seabed(vec2 p,float dep,float dist){vec3 b=texture2D(uB,p/5.1).rgb,b2=texture2D(uB,p/37.).rgb;float bl=dot(mix(b,b2,.4),vec3(.33));vec4 f=FB(p*.16);vec3 c=vec3(.72,.65,.53)*(.62+.82*bl)*(.93+.14*f.r);
 float wet=smoothstep(1.15,-.2,-dep+.5*(FB(p*.09).g-.5));c=mix(c,c*vec3(.66,.60,.53),wet);
 vec4 g=FB(p*.030+3.);float reef=smoothstep(.50,.62,g.r*.62+FB(p*.13).b*.42)*smoothstep(.9,2.6,dep);if(reef>.01){vec3 co=texture2D(uCo,p/11.).rgb*vec3(.34,.40,.24)*(.35+1.1*FB(p*.5).a);c=mix(c,co,reef*.86);}
 if(dep>0.&&dep<9.&&dist<320.){vec2 w=p*.42+vec2(FB(p*.2+uTime*.1).r,FB(p*.2+9.).g)*2.2;float a=1.-abs(FB(w).b*2.-1.),d=1.-abs(FB(w*1.7+4.).a*2.-1.);c*=.90+1.5*pow(a*d,5.)*smoothstep(0.,.8,dep)*smoothstep(9.,2.,dep)*smoothstep(320.,90.,dist);}
 return c;}
vec3 under(vec3 c,float d,float vy){float k=d*(1.+1./max(.55,abs(vy)));vec3 T=exp(-k*vec3(.30,.043,.036));vec3 sc=mix(vec3(.004,.30,.33),vec3(.0015,.050,.135),smoothstep(2.,20.,d));return c*T+sc*(1.-exp(-k*vec3(.10,.085,.085)))*.62;}`;
function materials(S) {
  const { T } = S, L = S.L, nT = noiseTex(), gmb = { value: box4(L.mask) }, u = o => ({ value: o });
  const common = (sh, frag, normal) => {
    Object.assign(sh.uniforms, { uF: u(nT), uM: uMask, uMB, uM2: u(S.gmask), uMB2: gmb, uT: u(T.turf_d), uB: u(T.sand_d), uBN: u(T.sand_n), uCo: u(T.coral_d), uR: u(T.rock_d), uRN: u(T.rock_n), uR2: u(T.rock2_d), uTime, uSC, uSea, uBaked, uRot });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC;varying vec4 vC;varying vec3 vW;varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aC;\n#ifdef USE_INSTANCING\nvW=(instanceMatrix*vec4(position,1.)).xyz;vWN=normalize(mat3(instanceMatrix)*normal);\n#else\nvW=position;vWN=normal;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uM,uM2,uT,uBN,uR,uRN,uR2;uniform vec4 uMB,uMB2;uniform mat3 uRot;uniform float uBaked;uniform vec3 uSC;varying vec4 vC;varying vec3 vW;varying vec3 vWN;float gAO=1.;vec3 gN=vec3(0.);\n' + NOISE + SEABED).replace('#include <map_fragment>', frag)
      .replace('#include <normal_fragment_maps>', '{normal=normalize(normal+(viewMatrix*vec4(uRot*gN,0.)).xyz);}')
      .replace('#include <aomap_fragment>', `float ao=vC.x*gAO,inb=smoothstep(uSC.z,uSC.z-22.,length(vW.xz-uSC.xy)),bs=mix(1.,vC.y,uBaked);float cs=uBaked*smoothstep(.52,.66,FB((vW.xz+vW.y*vec2(.66,.73))*.0046+vec2(1.3,7.4)+uTime*vec2(.0022,.0009)).r);reflectedLight.directSpecular*=.2;
 reflectedLight.directDiffuse*=(1.-.55*cs)*mix(bs,1.,inb)*mix(.75,1.,gAO);reflectedLight.indirectDiffuse*=ao*1.3;reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.085,.105,.085)*(1.-vC.x);reflectedLight.indirectSpecular*=ao;`);
  };
  // limestone: pale grey and cream, black and rust streaks running down it, jungle on anything flat enough
  const rockF = `
 vec3 wn=normalize(vWN);float dist=length(vViewPosition);vec2 an=pow(abs(wn.xz),vec2(3.));an/=an.x+an.y+1e-4;vec2 ux=vec2(vW.z,vW.y),uz=vec2(vW.x,vW.y);float h=mix(vW.x,vW.z,step(.5,an.x))+.35*(vW.x+vW.z),wall=smoothstep(.55,.25,wn.y),flat_=smoothstep(.62,.86,abs(wn.y));
 #define W2(t,s,o) (texture2D(t,ux/s+o).rgb*an.x+texture2D(t,uz/s+o+.37).rgb*an.y)
 vec4 f1=FB(vec2(h*.021,vW.y*.017)+4.),f2=FB(vec2(h*.30,vW.y*.016)),f3=FB(vec2(h*.05,vW.y*.040)+2.),f4=FB(vec2(h*.95+3.,vW.y*.022+5.)),f5=FB(vec2(h*.012,vW.y*.012)+70.);
 vec3 t=W2(uR,vec2(19.,24.),0.);if(flat_>.01)t=mix(t,texture2D(uR2,vW.xz/11.).rgb,flat_);float sel=smoothstep(.40,.60,f1.r)*.8*(1.-flat_);if(sel>.01)t=mix(t,W2(uR2,vec2(13.,15.),0.),sel);float Lm=dot(t,vec3(.35,.5,.15));
 if(dist<80.)t=mix(t,t*(.55+W2(uR,vec2(4.6,5.7),.2).g),smoothstep(80.,10.,dist)*.6);
 t=mix(vec3(Lm),t,.42)*vec3(1.02,1.03,1.0);
 t*=mix(vec3(1.),vec3(.30,.31,.33),clamp(smoothstep(.53,.70,f2.r)*smoothstep(.30,.55,f3.r)+.55*smoothstep(.62,.78,f4.r),0.,1.)*.74*wall);
 float ov=smoothstep(.05,-.45,wn.y);t=mix(t,t*vec3(1.30,.74,.40),clamp(smoothstep(.55,.74,f2.g)*smoothstep(.36,.6,f3.g)*.8+ov*.5*smoothstep(.35,.6,f2.r),0.,1.)*.85*wall);
 t=mix(t,vec3(.60,.57,.50)*(.7+.5*Lm),smoothstep(.60,.76,f2.b)*.45*wall);
 float moss=smoothstep(.50,.72,f3.b)*smoothstep(-.1,.4,wn.y);t=mix(t,vec3(.050,.082,.022)*(.6+1.2*Lm),moss*.62*step(5.,vW.y));
 float wet=smoothstep(uSea+3.2,uSea+.4,vW.y+.9*(f4.a-.5));t*=mix(vec3(1.),vec3(.34,.33,.29),wet);
 t*=mix(vec3(.66,.69,.72),vec3(1.08,1.04,.97),smoothstep(.32,.62,f5.r));t=mix(t,t*vec3(1.16,.86,.60),smoothstep(.55,.72,f1.g)*.7*wall);t*=.98;
 float ju=smoothstep(.35,.6,vC.z+.35*(FB(vW.xz*.22).r-.5));if(ju>.01){vec3 jc=mix(vec3(.026,.048,.012),vec3(.060,.088,.022),FB(vW.xz*.31).g)*(.55+.9*texture2D(uT,vW.xz/3.7).g);t=mix(t,jc,ju);}
 diffuseColor.rgb*=pow(max(t,vec3(0.)),vec3(1.12))*.92;gAO=mix(.72,1.,smoothstep(.10,.42,Lm));
 float nk=smoothstep(700.,60.,dist);if(nk>.02){vec3 a=texture2D(uRN,ux/vec2(19.,24.)).xyz*2.-1.,b=texture2D(uRN,uz/vec2(19.,24.)+.37).xyz*2.-1.;gN=vec3(b.x*an.y,a.y*an.x+b.y*an.y,a.x*an.x);if(dist<130.){vec3 c=texture2D(uRN,ux/vec2(6.,7.)).xyz*2.-1.,d=texture2D(uRN,uz/vec2(6.,7.)).xyz*2.-1.;gN+=.6*smoothstep(130.,40.,dist)*vec3(d.x*an.y,c.y*an.x+d.y*an.y,c.x*an.x);}gN*=(1.15*nk+.1)*(1.-ju*.6)*(1.-flat_*.6);}`;
  const rock = new THREE.MeshStandardMaterial({ roughness: .93, envMapIntensity: 0 }); rock.onBeforeCompile = sh => common(sh, rockF);
  const stal = rock.clone(); stal.side = THREE.DoubleSide; stal.onBeforeCompile = rock.onBeforeCompile;
  // everything you walk on: sand, wet sand and salt grass low down, jungle floor and bare limestone on top, and the golf where the distances say
  const ground = new THREE.MeshStandardMaterial({ roughness: .96, envMapIntensity: 0 });
  ground.onBeforeCompile = sh => common(sh, `
 vec2 p=vec2(vW.x,-vW.z);vec3 m;vec2 q1=(p-uMB.xy)/uMB.zw;if(q1.x>.004&&q1.x<.996&&q1.y>.004&&q1.y<.996)m=texture2D(uM,q1).rgb;else m=texture2D(uM2,(p-uMB2.xy)/uMB2.zw).rgb;m=(.5-m)*16.;float fF=m.r,fG=m.g,fB=m.b,dist=length(vViewPosition),dep=uSea-vW.y;
 vec4 n16=FB(p*.16),nm=FB(p*.075+11.);float n1=n16.r,n2=FB(p*1.3).g,aa=max(fwidth(p.x)+fwidth(p.y),.05)*.6,near1=smoothstep(60.,8.,dist),topk=step(.5,vC.z),sl=1.-normalize(vWN).y,land=step(.02,-dep);
 float tA=texture2D(uT,p/1.7).g,tB=.5,tD=.5,tC=texture2D(uT,p/9.1).g;if(dist<62.)tB=texture2D(uT,p/.43+.3).g;if(dist<15.)tD=texture2D(uT,p/.21+.6).g;float vn1=smoothstep(14.,2.,dist);
 vec3 c=topk>.5?vec3(0.):seabed(p,dep,dist);
 float wr=smoothstep(.16,.0,abs(-dep-1.9-.5*(FB(p*.06).b-.5)))*smoothstep(.42,.66,FB(p*.8).a);c=mix(c,vec3(.13,.10,.05),wr*.5*(1.-topk));
 vec3 lime=vec3(.42,.41,.37)*(.45+.9*texture2D(uR2,p/8.).g);if(topk>.5){vec3 jung=mix(vec3(.085,.098,.030),vec3(.13,.135,.05),n16.g)*(.45+1.05*texture2D(uT,p/2.9).g);c=mix(jung,lime,smoothstep(.50,.66,FB(p*.085+40.).b*.8+.22*n2+.9*sl)*.8);}
 float dg=smoothstep(.47,.63,nm.r+.10*n2)*smoothstep(2.3,3.1,vW.y-uSea*.3)*(1.-topk);c=mix(c,vec3(.17,.185,.062)*(.45+1.1*tA),dg*.78);c=mix(c,lime*.75,smoothstep(.26,.5,sl)*step(.8,vW.y));
 float blade=mix(1.,.30+tB*1.4,near1)*mix(1.,.40+tD*1.2,vn1)*mix(1.,.62+tA*.76,smoothstep(160.,20.,dist))*(.86+.28*tC);
 vec3 rough=vec3(.066,.108,.020)*(.45+1.1*tA)*(.8+.45*n1)*mix(1.,.55+tB*.9,near1);rough=mix(rough,vec3(.15,.15,.05)*(.5+tA),smoothstep(.5,.75,FB(p*.23+5.).r)*.35);
 float mow=smoothstep(-.12,.12,sin((p.x*.86+p.y*.5)*3.14159/6.2)),mow2=smoothstep(-.1,.1,sin((p.x*-.7+p.y*.72)*3.14159/6.2));
 vec3 fair=mix(vec3(.056,.122,.020),vec3(.082,.164,.027),mow)*mix(.96,1.04,mow2)*blade*(.90+.2*n1);
 vec3 grn=mix(vec3(.092,.188,.036),vec3(.106,.208,.042),smoothstep(-.1,.1,sin(p.x*3.14159/1.5)))*(.93+.14*tA)*mix(1.,.62+tB*.76,near1)*mix(1.,.50+tD*1.0,vn1);vec3 coll=vec3(.086,.158,.024)*blade;
 float w=smoothstep(.55,-.55,min(fF-5.4,fG-5.4)+5.2*(FB(p*.42).b-.5)+.9*(n2-.5))*land;c=mix(c,rough,w);
 float cut=smoothstep(aa,-aa,fF)*land;c=mix(c,fair,cut);c*=1.-.30*smoothstep(.55,0.,abs(fF-.28))*(1.-cut)*w;float ap=smoothstep(aa,-aa,fG-2.6)*land;c=mix(c,coll,ap);float gr=smoothstep(aa,-aa,fG)*land;c=mix(c,grn,gr);c*=1.-.18*smoothstep(.3,0.,abs(fG-.12))*land;
 float bk=smoothstep(aa,-aa,fB)*land;if(fB<.8){float bl=dot(texture2D(uB,p/5.1).rgb,vec3(.33));vec3 sb=vec3(.84,.775,.65)*(.80+.4*bl)*(.95+.07*sin((p.x*.6+p.y)*16.)*near1);c=mix(c,vec3(.024,.044,.009),smoothstep(.62,.12,fB)*(1.-bk)*.85*w);c=mix(c,sb,bk);gAO*=mix(1.,.5,smoothstep(-.9,.05,fB)*bk);}
 diffuseColor.rgb*=c;vec3 k=(texture2D(uBN,p/5.1).xyz*2.-1.)*(1.-w)*(1.-topk*.4)*.9+(vec3(tA,tB,0.)-.5)*vec3(.55,.55,0.)*max(w,topk)*near1*(1.-.8*gr)*(1.-bk);gN=vec3(k.x,0.,-k.y)*.62;`);
  // the sea: one sheet, nothing drawn under it
  const water = new THREE.MeshStandardMaterial({ roughness: .09, metalness: 0, envMapIntensity: .5 });
  water.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uF: u(nT), uTime, uSea, uRot, uDay, uB: u(T.sand_d), uCo: u(T.coral_d), uBed, uBB, uB2: u(S.gbed), uBB2: { value: box4(L.bed) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform mat3 uRot;uniform float uDay;uniform sampler2D uBed,uB2;uniform vec4 uBB,uBB2;varying vec3 vW;vec3 gE=vec3(0.);float gFo=0.;\n' + NOISE + SEABED + `
 float bedAt(vec2 p){vec2 q=(p-uBB.xy)/uBB.zw;if(q.x>.003&&q.x<.997&&q.y>.003&&q.y<.997)return texture2D(uBed,q).r;q=(p-uBB2.xy)/uBB2.zw;return mix(-26.,texture2D(uB2,q).r,step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.));}`)
      .replace('#include <map_fragment>', `{vec2 p=vec2(vW.x,-vW.z);vec3 V=transpose(mat3(viewMatrix)*uRot)*normalize(-vViewPosition);V=-V;float D=length(vViewPosition),d0=uSea-bedAt(p);
 vec2 o=vec2(V.x,-V.z)/max(.30,-V.y)*clamp(d0,0.,7.)*.55;float d=max(uSea-bedAt(p+o),min(d0,.4));d=mix(d,d0,smoothstep(1.2,.2,d0));vec3 c=under(seabed(p+o,d,D)*2.5,max(d,0.),V.y);
 float wv=FB(p*.16+uTime*.012).r*.75+FB(p*1.4-uTime*.03).g*.22,foam=smoothstep(.50,.10,d0+wv*.75-.38)*(.35+.65*smoothstep(.3,.6,FB(p*1.1).b));float ln=smoothstep(.12,.0,abs(d0-1.05-wv*1.1+.5+.12*sin(uTime*.5+p.x*.02)))*smoothstep(.45,.62,FB(p*.10+5.).a)*.55;gFo=max(foam,ln)*smoothstep(900.,300.,D);
 c=mix(c,vec3(1.9,2.0,1.98),gFo*.8);diffuseColor.rgb=c*.20;gE=c*.36*uDay;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness+.14*smoothstep(80.,900.,length(vViewPosition)),.8,gFo);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;')
      .replace('#include <normal_fragment_maps>', `{vec2 q=vW.xz;float D=length(vViewPosition),f=1./(1.+D*.012);vec2 a=q*.28+uTime*.2,b=q*.83-uTime*.3;float e=.4;
#define HH(o) (FB(a+(o)*.28).r+.45*FB(b+(o)*.83).g)
 float h0=HH(vec2(0.)),hx=HH(vec2(e,0.)),hz=HH(vec2(0.,e));normal=normalize(normal+(viewMatrix*vec4(uRot*vec3((h0-hx)*.62*f,0.,(h0-hz)*.62*f),0.)).xyz);}`);
  };
  dome = new THREE.Mesh(new THREE.SphereGeometry(9000, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { t: { value: T.sky }, rot: { value: .50 }, tint: U.tint, grey: U.grey }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D t;uniform float rot,grey;uniform vec3 tint;varying vec3 d;void main(){vec3 n=normalize(d);float u=fract(atan(n.x,-n.z)/6.28318+rot),v=acos(clamp(n.y,-1.,1.))/3.14159*2048./1100.;vec4 q=textureGrad(t,vec2(u,1.-min(v,.93)),vec2(.0004,0.),vec2(0.,.0009));vec3 c=q.rgb;float g=dot(c,vec3(.3,.6,.1));c=mix(vec3(g),c,1.12)*vec3(.88,1.06,1.06);c=mix(c,vec3(.66,.80,.93),smoothstep(.12,-.01,n.y)*.85);c=mix(c,vec3(.55+.25*g),grey)*tint;gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}' }));
  dome.renderOrder = -5; dome.frustumCulled = false; dome.geometry.userData.keep = true;
  if (R0) { const e = new THREE.Scene(); e.add(new THREE.Mesh(dome.geometry, dome.material)); const pm = new THREE.PMREMGenerator(R0); water.envMap = pm.fromScene(e, 0, 1, 12000).texture; pm.dispose(); }
  // leaves: lit by the way the crown faces, dark inside, a little sun coming through
  const leafy = (map, o = {}) => { const m = new THREE.MeshStandardMaterial({ map, alphaTest: .42, side: THREE.DoubleSide, roughness: .85, envMapIntensity: 0, ...o }); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uSC, uBaked });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float sh;attribute vec2 lit;varying float vS;varying vec2 vL;varying vec2 vX;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=sh;vL=lit;vX=(instanceMatrix*vec4(position,1.)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS;varying vec2 vL;varying vec2 vX;uniform vec3 uSC;uniform float uBaked;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;').replace('#include <aomap_fragment>', 'float inb=smoothstep(uSC.z,uSC.z-22.,length(vX-uSC.xy)),bs=mix(mix(1.,vL.y,uBaked),1.,inb);reflectedLight.directSpecular*=.3;reflectedLight.directDiffuse*=vS*bs;reflectedLight.indirectDiffuse*=vS*(.35+.75*vL.x);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.16,.20,.03)*bs*vS*uBaked;'); }; return m; };
  // a far tree: one card that turns to the camera, with the picture taken nearest to the height you see it from
  const far = new THREE.MeshStandardMaterial({ map: T.far, alphaTest: .45, roughness: 1, envMapIntensity: 0 });
  far.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uSC, uBaked });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 lit;varying vec3 vL;varying vec2 vK;varying vec3 vUp;').replace('#include <uv_vertex>', '')
      .replace('#include <begin_vertex>', `float palm=step(3.5,lit.z*255.),s0=length(instanceMatrix[0].xyz);vec3 transformed=vec3(0.,mix(.58,.60,palm),0.);vK=position.xy;`)
      .replace('#include <project_vertex>', `vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(transformed,1.);vUp=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz);float hs=mix(1.42,.74,palm)*s0,ds=length(mvPosition.xyz),el=dot(vUp,-mvPosition.xyz/ds);float row=el<.30?0.:el<.72?1.:2.;
 vUv=vec2((floor(lit.z*255.+.5)+.5+position.x*.497)/6.,(2.-row+.5+position.y*.497)/3.);vL=vec3(lit.xy,length((instanceMatrix*vec4(0.,0.,0.,1.)).xz-uSCv.xy)<uSCv.z-12.?1.:0.);mvPosition.xyz*=1.-min(.5,hs*.45/ds);mvPosition.xy+=position.xy*hs;gl_Position=projectionMatrix*mvPosition;`).replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=vec3(0.,0.,1.);').replace('varying vec2 vK;', 'varying vec2 vK;uniform vec3 uSCv;');
    sh.uniforms.uSCv = uSC;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;varying vec2 vK;varying vec3 vUp;uniform float uBaked;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vec3(vK*.95,sqrt(max(.05,1.-dot(vK,vK))))+vUp*.45);vec3 geometryNormal=normal;')
      .replace('#include <aomap_fragment>', 'float bs=mix(mix(1.,vL.y,uBaked),1.,vL.z);reflectedLight.directSpecular*=0.;reflectedLight.directDiffuse*=bs;reflectedLight.indirectDiffuse*=(.6+.6*vL.x);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.16,.20,.03)*bs*uBaked;'); };
  const depth = map => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .42, side: THREE.DoubleSide });
  const tuft = new THREE.MeshStandardMaterial({ map: T.tuft, alphaTest: .35, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0, color: raw(0x9dab62) }); tuft.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;'); };
  M = { rock, stal, ground, water, leaf: leafy(T.leaf, { color: new THREE.Color(0xc8cfae) }), frond: leafy(T.frond, { color: new THREE.Color(0xc4c69a) }), leafD: depth(T.leaf), frondD: depth(T.frond), trunk: new THREE.MeshStandardMaterial({ color: 0x8f7f68, roughness: .95, envMapIntensity: 0 }), far, tuft, plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, envMapIntensity: .1, side: THREE.DoubleSide }) };
}

/* ---------- geometry from the files ---------- */
function unpack(F, c) {   // baked in x, y north, up; drawn in x, up, z south
  const n = c.nv, q = view(F, Uint16Array, c.v, n * 3), nq = view(F, Int8Array, c.n, n * 3), a = view(F, Uint8Array, c.c, n * 4), P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4);
  let x = 0, y = 0, z = 0; for (let i = 0; i < n; i++) { x = (x + q[i]) & 65535; y = (y + q[n + i]) & 65535; z = (z + q[2 * n + i]) & 65535; P[i * 3] = c.p[0] + x * .02; P[i * 3 + 1] = c.p[2] + z * .02; P[i * 3 + 2] = -(c.p[1] + y * .02); N[i * 4] = nq[i]; N[i * 4 + 1] = nq[2 * n + i]; N[i * 4 + 2] = -nq[n + i]; for (let k = 0; k < 4; k++) C[i * 4 + k] = a[k * n + i]; }
  const d = view(F, c.w ? Uint32Array : Uint16Array, c.i, c.ni), I = n > 65535 ? new Uint32Array(c.ni) : new Uint16Array(c.ni); let hi = 0; for (let i = 0; i < c.ni; i++) { const v = hi - d[i]; I[i] = v; if (v === hi) hi++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(C, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
const D0 = new THREE.Object3D(), inst = (g, m, n, name) => { const q = new THREE.InstancedMesh(g, m, n); q.name = name; q.frustumCulled = false; return q; };
let FARG = null;
function isles(S, group) {
  FARG ||= S.L.far.map(c => { const g = unpack(S.land, c); g.userData.keep = true; return g; });
  FARG.forEach((g, k) => { const L = S.L.isles.filter(f => f[0] === k); if (!L.length) return; const q = inst(g, M.rock, L.length, 'isle'); L.forEach((f, j) => { D0.position.set(f[1], 0, f[2]); D0.rotation.set(0, f[4], 0); D0.scale.set(f[3], f[3] * f[5], f[3]); D0.updateMatrix(); q.setMatrixAt(j, D0.matrix); }); group.add(q); });
}
function buildGround(h, T, F, fr, group) {   // the hole's own ground: the field the ball is played on, fine where it is mown
  const D = h.field, Lt = F.head.light, lt = view(F, Uint8Array, Lt.o, Lt.nx * Lt.nz * 2), nx = D.nx, nz = D.nz, Y = new Float32Array(nx * nz), dr = view(F, Uint8Array, F.head.draw, nx * nz), B = 8, bx = Math.ceil((nx - 1) / B), bz = Math.ceil((nz - 1) / B), st = new Uint8Array(bx * bz), wet = -1.1 - fr.base;
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) Y[k] = T.groundAt(D.x0 + i * D.cell, D.z0 + j * D.cell);
  const mown = c => { const n = D.codes[c]; return n !== 'desert' && n !== 'void' && n !== 'water' && n !== 'waste' && n !== 'beach'; }, L = [...h.line, ...Object.values(h.tees)];
  const near = (x, z) => { let m = 1e9; for (let i = 1; i < h.line.length; i++) { const [ax, az] = h.line[i - 1], [cx, cz] = h.line[i], ex = cx - ax, ez = cz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))); m = Math.min(m, Math.hypot(x - ax - ex * t, z - az - ez * t)); } for (const [ax, az] of L) m = Math.min(m, Math.hypot(x - ax, z - az)); return m; };
  for (let v = 0; v < bz; v++) for (let u = 0; u < bx; u++) { let g = false, mix = false, dry = false, any = false; const d0 = dr[v * B * nx + u * B] & 13; for (let j = v * B; j <= Math.min(nz - 1, v * B + B); j++) for (let i = u * B; i <= Math.min(nx - 1, u * B + B); i++) { const k = j * nx + i; if (mown(D.s[k])) g = true; if ((dr[k] & 13) !== d0) mix = true; if (dr[k] < 9) any = true; if (Y[k] > wet) dry = true; }
    const d = near(D.x0 + (u + .5) * B * D.cell, D.z0 + (v + .5) * B * D.cell); st[v * bx + u] = !any || !dry ? 0 : g || mix ? 1 : d < 60 ? 2 : 4; }
  const G0 = 7; for (let V = 0; V < bz; V += G0) for (let W = 0; W < bx; W += G0) {
    const P = [], N = [], C = [], I = [];
    for (let v = V; v < Math.min(bz, V + G0); v++) for (let u = W; u < Math.min(bx, W + G0); u++) {
      const s = st[v * bx + u]; if (!s) continue; const n = B / s, b = P.length / 3, sk = [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([a, c]) => { const q = (v + c) * bx + u + a; return u + a >= 0 && u + a < bx && v + c >= 0 && v + c < bz && st[q] !== s; }), ks = [];
      const put = (i, j, dy) => { const ii = Math.min(nx - 1, i), jj = Math.min(nz - 1, j), k = jj * nx + ii, x = D.x0 + ii * D.cell, z = D.z0 + jj * D.cell, y = Y[k], g = (a, c) => { const q = Math.max(0, Math.min(nz - 1, jj + c)) * nx + Math.max(0, Math.min(nx - 1, ii + a)); return dr[q] === dr[k] || Math.abs(Y[q] - y) < 2.5 ? Y[q] : y; };
        const gx = (g(1, 0) - g(-1, 0)) / (2 * D.cell), gz = (g(0, 1) - g(0, -1)) / (2 * D.cell), l = Math.hypot(gx, 1, gz), [X, Zz] = fr.from(x, z), [ax, az] = fr.dirFrom(-gx / l, -gz / l), q = Math.min(Lt.nz - 1, Math.round(jj / 2)) * Lt.nx + Math.min(Lt.nx - 1, Math.round(ii / 2));
        P.push(X, y + fr.base - dy, Zz); N.push(ax * 127, 127 / l, az * 127, 0); C.push(lt[q], lt[Lt.nx * Lt.nz + q], dr[k] ? 255 : 0, 255); return k; };
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) ks.push(put(u * B + i * s, v * B + j * s, 0));
      const quad = q => { const r = dr[ks[q[0]]]; if (r > 8 || q.some(e => dr[ks[e]] > 8 || (dr[ks[e]] === 1) !== (r === 1))) return false; const y = q.map(e => Y[ks[e]]); return Math.max(...y) > wet && Math.max(...y) - Math.min(...y) < 4 * s; };
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, c = a + 1, d = a + n + 1, e = d + 1; if (quad([a, c, d, e])) I.push(b + a, b + d, b + c, b + c, b + d, b + e); }
      const edge = (f, side) => { if (!sk[side]) return; let p0 = -1, k0 = 0; for (let t = 0; t <= n; t++) { const [i, j] = f(t), top = j * (n + 1) + i, k = ks[top], lo = P.length / 3; put(u * B + i * s, v * B + j * s, .7); if (t && dr[k] < 9 && dr[k0] < 9 && (dr[k0] === 1) === (dr[k] === 1) && Math.abs(Y[k] - Y[k0]) < 4) I.push(b + p0, b + top, lo, b + p0, lo, lo - 1, b + p0, lo, b + top, b + p0, lo - 1, lo); p0 = top; k0 = k; } };
      edge(t => [t, 0], 0); edge(t => [t, n], 1); edge(t => [0, t], 2); edge(t => [n, t], 3);
    }
    if (I.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(N), 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(C), 4, true)); g.setIndex(I); const q = new THREE.Mesh(g, M.ground); q.receiveShadow = true; q.castShadow = true; q.name = 'field'; group.add(q); }
  }
}
let SHAPES = null;
const quadGeo = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 1, 2, 2, 1, 3]); return g; };
const bill = (u0, u1) => { const P = [], V = [], N = [], I = []; for (let k = 0; k < 2; k++) { const a = k / 2 * Math.PI, c = Math.cos(a) * .75, s = Math.sin(a) * .75, b = P.length / 3; P.push(-c, 0, -s, c, 0, s, -c, 1, -s, c, 1, s); V.push(u0, 0, u1, 0, u0, .99, u1, .99); for (let q = 0; q < 4; q++) N.push(0, 1, 0); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.userData.keep = true; return g; };
function plant(F, group, coarse) {
  SHAPES ||= { crown: [1, 2, 3].map(s => crownGeo(110, .34, s)), palm: [0, 1].map(palmGeo), stal: stalGeo(), tuft: [0, 1, 2, 3].map(k => bill(k / 4 + .002, k / 4 + .248)) };
  const col = new THREE.Color(), rows = k => { const Q = F.head.props[k], n = Q.n, q = view(F, Uint16Array, Q.o, n * 7); return Array.from({ length: n }, (_, i) => ({ x: Q.p[0] + q[i] / 20, y: Q.p[1] + q[n + i] / 50, z: -(Q.p[2] + q[2 * n + i] / 20), s: q[3 * n + i] / 1000, r: q[4 * n + i] / 1000, k: q[5 * n + i], a: q[6 * n + i] >> 8, u: q[6 * n + i] & 255 })); };
  const some = (g0, m, L, name, set, o = {}) => { if (!L.length) return; const g = g0.clone(), lt = new Uint8Array(L.length * 2), q = inst(g, m, L.length, name); L.forEach((p, i) => { set(p, i); D0.updateMatrix(); q.setMatrixAt(i, D0.matrix); if (o.tint) q.setColorAt(i, col.setHSL(...TINT(i))); lt[i * 2] = p.a; lt[i * 2 + 1] = p.u; }); g.setAttribute('lit', new THREE.InstancedBufferAttribute(lt, 2, true)); g.userData.keep = false; q.castShadow = !!o.cast; q.receiveShadow = true; if (o.depth) q.customDepthMaterial = o.depth; group.add(q); return q; };
  const tall = i => .85 + .75 * ((i * 31 % 17) / 17), T1 = rows('tree');
  SHAPES.crown.forEach((g, k) => some(g, M.leaf, T1.filter((_, i) => i % 3 === k), 'crown', (p, i) => { D0.position.set(p.x, p.y - .3, p.z); D0.rotation.set(0, p.r, 0); D0.scale.set(p.s, p.s * tall(i), p.s); }, { tint: 1, cast: 1, depth: M.leafD }));
  const P1 = rows('palm'), pset = p => { D0.position.set(p.x, p.y - .2, p.z); D0.rotation.set(0, p.r, 0); D0.scale.setScalar(p.s); };
  SHAPES.palm.forEach((g, k) => { const L = P1.filter(p => p.k % 2 === k); some(g.fronds, M.frond, L, 'palm', pset, { cast: 1, depth: M.frondD }); some(g.trunk, M.trunk, L, 'trunk', pset, { cast: 1 }); });
  { const A = [...rows('far').map(p => ({ ...p, c: p.k % 4 })), ...rows('palmfar').map(p => ({ ...p, c: 4 + p.k % 2 }))]; if (A.length) { const g = quadGeo(), l = new Uint8Array(A.length * 4), q = inst(g, M.far, A.length, 'far'); A.forEach((p, i) => { D0.position.set(p.x, p.y - .3, p.z); D0.rotation.set(0, 0, 0); D0.scale.setScalar(p.s * (p.c < 4 ? 1.08 : 1)); D0.updateMatrix(); q.setMatrixAt(i, D0.matrix); q.setColorAt(i, p.c < 4 ? col.setHSL(...TINT(i)).multiply(new THREE.Color(0xc8cfae)) : col.setRGB(1, 1, 1)); l.set([p.a, p.u, p.c, 255], i * 4); }); g.setAttribute('lit', new THREE.InstancedBufferAttribute(l, 4, true)); q.receiveShadow = true; group.add(q); } }
  { const L = rows('stal'); if (L.length) { const g = SHAPES.stal.clone(), c = new Uint8Array(L.length * 4), q = inst(g, M.stal, L.length, 'stal'); g.userData.keep = false; L.forEach((s, i) => { const w = .32 + s.s * .115; D0.position.set(s.x, s.y, s.z); D0.rotation.set(0, s.r, 0); D0.scale.set(w, s.s, w); D0.updateMatrix(); q.setMatrixAt(i, D0.matrix); c.set([Math.max(60, s.a), s.u, 0, 255], i * 4); }); g.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 4, true)); q.castShadow = q.receiveShadow = true; group.add(q); } }
  const G = rows('tuft').filter((_, i) => !coarse || i % 3); SHAPES.tuft.forEach((g, k) => { const L = G.filter(p => p.k === k); if (!L.length) return; const q = inst(g, M.tuft, L.length, 'tuft'); L.forEach((p, i) => { D0.position.set(p.x, p.y, p.z); D0.rotation.set(0, p.r, 0); D0.scale.setScalar(p.s * .6); D0.updateMatrix(); q.setMatrixAt(i, D0.matrix); }); q.receiveShadow = true; group.add(q); });
}
// a few longtail boats, a stilt village under the first island, huts in the lagoon, the other greens' flags: one mesh, painted
function built(S, h, group) {
  const P = [], N = [], C = [], I = [], c = new THREE.Color(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), sea = uSea.value;
  const add = (g, m, hex) => { const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal, q = g.index; nm.getNormalMatrix(m); c.setHex(hex); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); } for (let i = 0; i < q.count; i++) I.push(b + q.getX(i)); g.dispose(); };
  const part = (G, g, x, y, z, hex, rx = 0, ry = 0, rz = 0, s = null) => { D0.position.set(x, y, z); D0.rotation.set(rx, ry, rz); D0.scale.set(...(s || [1, 1, 1])); D0.updateMatrix(); add(g, G.clone().multiply(D0.matrix), hex); }, at = (x, y, z, ry, s = 1) => { D0.position.set(x, y, z); D0.rotation.set(0, ry, 0); D0.scale.setScalar(s); D0.updateMatrix(); return D0.matrix.clone(); }, bx = (w, y, d) => new THREE.BoxGeometry(w, y, d);
  const near = (x, z) => h.line.some(([a, b]) => { const [X, Z] = FR.from(a, b); return Math.hypot(X - x, Z - z) < 620; });
  const boat = (x, z, ry, hex) => { z = -z; if (!near(x, z)) return; const G = at(x, sea - .12, z, ry), q = [], t = [], n = 14; for (let i = 0; i <= n; i++) { const k = i / n, u = (k - .45) * 11, w = 1.05 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, k * .86 + .10))), .7), y = .15 + 1.9 * Math.pow(Math.max(0, k - .62) / .38, 2.2) + .35 * Math.pow(Math.max(0, .2 - k) / .2, 2); for (const [s, a] of [[-1, .62 + y], [-.55, -.1 + y * .7], [.55, -.1 + y * .7], [1, .62 + y]]) q.push(u, a, s * w); } for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k; t.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(t); g.computeVertexNormals(); add(g, G, hex); part(G, bx(6.5, .08, 1.5), -.6, .42, 0, 0x6b4a2f); part(G, bx(4.2, .1, 1.9), -.9, 2.35, 0, 0xe9e3d2); for (const a of [-2.8, 1]) for (const s of [-.8, .8]) part(G, bx(.07, 1.8, .07), a, 1.5, s, 0x3c2a1e); [0xd8362a, 0xf0b429, 0x2f7fbf].forEach((e, i) => part(G, bx(.10, .85 - .14 * i, .16), 5.55 + .05 * i, 2.55 - .12 * i, 0, e, 0, 0, -.25)); };
  [[176, 478, .7, 0x2f6f8f], [190, 505, 2.0, 0x9c3b26], [735, 215, .2, 0x2c7a5a], [1010, 455, 1.2, 0x9c3b26], [1180, 520, 2.8, 0x2f6f8f], [1470, 800, 1.1, 0x2c7a5a], [1395, 1440, 2.4, 0x9c3b26], [655, 1105, .6, 0x2f6f8f], [600, 1420, -.8, 0x2c7a5a], [250, 1590, .5, 0x9c3b26], [262, 1520, 1.6, 0x2f6f8f], [1500, 1190, .4, 0x9c3b26], [1000, 830, 2.2, 0x2c7a5a], [610, 560, .9, 0x9c3b26], [1690, 1130, .4, 0x2f6f8f], [96, 318, .4, 0x2c7a5a]].forEach(b => boat(...b));
  const hut = (x, z, y, ry, s = 1, st = 6, wall = null) => { z = -z; if (!near(x, z)) return; const G = at(x, y, z, ry, s); part(G, bx(8, .3, 7), 0, 0, 0, 0x6b4a2f); part(G, bx(5.6, 2.8, 4.6), -.4, 1.5, -.4, wall || [0x8a6a48, 0x7a8a86, 0xa07a52][Math.floor(x) % 3]); part(G, bx(1.1, 2, .1), -.4, 1.2, 1.95, 0x3c2a1e); part(G, new THREE.CylinderGeometry(.01, 5.4, 2.6, 4, 1).rotateY(Math.PI / 4), -.3, 4.2, -.2, 0x9a835a, 0, 0, 0, [1.05, 1, .86]); for (const a of [-3.6, 0, 3.6]) for (const b of [-3, 3]) part(G, bx(.22, st, .22), a, -st / 2, b, 0x3c2a1e); };
  [[470, 548, .2], [487, 556, -.1], [505, 560, .15], [524, 563, 0], [543, 566, -.2], [562, 566, .1], [582, 564, .2], [495, 574, .05], [532, 580, -.1], [568, 581, .2]].forEach(e => hut(e[0], e[1], 3.6, e[2])); hut(352, 1590, 5.2, -.7, 1.5, 4, 0xd9cdb0); hut(330, 1599, 5.0, -.5, 1.1, 4); hut(322, 436, 28, .5, 1.3, 3);
  const I0 = new THREE.Matrix4(); if (near(525, -570)) part(I0, bx(130, .25, 2.4), 525, 3.4, -570, 0x6b4a2f);
  S.L.greens.forEach((g, i) => { if (i === h.n - 1) return; part(I0, new THREE.CylinderGeometry(.05, .05, 2.4, 5), g[0], g[1] + 1.2, g[2], 0xf6f2e6); part(I0, bx(1, .6, .05), g[0] + .5, g[1] + 2.1, g[2], 0xe8451f); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const m = new THREE.Mesh(g, M.plain); m.castShadow = m.receiveShadow = true; m.name = 'built'; group.add(m);
}

/* ---------- the hole ---------- */
export function buildCanyon(h, T, { group, coarse, renderer, onReady }) {   // the name main.js calls on both land-first courses
  R0 = renderer; const id = ++current, a = h.frame.heading * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), X0 = h.frame.x, Z0 = -h.frame.y, base = h.frame.base;
  const fr = { base, to: (X, Z) => { const x = X - X0, z = Z - Z0; return [x * c + z * s, -x * s + z * c]; }, from: (x, z) => [X0 + x * c - z * s, Z0 + x * s + z * c], dirFrom: (x, z) => [x * c - z * s, x * s + z * c] };
  const world = new THREE.Group(); world.name = 'karst'; world.rotation.y = a; { const [ox, oz] = fr.to(0, 0); world.position.set(ox, -base, oz); } group.add(world);
  world.updateMatrixWorld(true); uRot.value.set(c, 0, s, 0, 1, 0, -s, 0, c); FR = fr; SH.at = null; uSea.value = Number.isFinite(h.sea) ? h.sea + base : .35;
  const ready = preload(h.n).then(([S, F]) => {
    if (id !== current) return;
    for (const u of [uMask, uBed]) if (u.value) u.value.dispose(); uMask.value = maskTex(F, F.head.mask, 3); uMB.value = box4(F.head.mask); uBed.value = bedTex(F, F.head.bed); uBB.value = box4(F.head.bed);
    for (const k of F.head.mesh) { const q = new THREE.Mesh(unpack(F, k), k.k === 'rock' ? M.rock : M.ground); q.name = k.k; q.castShadow = q.receiveShadow = true; world.add(q); }
    buildGround(h, T, F, fr, world); isles(S, world); plant(F, world, coarse); built(S, h, world);
    const w = new THREE.Mesh(new THREE.RingGeometry(.1, 14000, 48, 7).rotateX(-Math.PI / 2), M.water); w.geometry.translate(X0, uSea.value, Z0); w.receiveShadow = true; w.frustumCulled = false; w.name = 'sea'; world.add(w); world.updateMatrixWorld(true); SH.at = null;
    if (dome) { dome.rotation.y = a; group.parent?.add(dome); }
    window.__canyonReady = h.n; onReady?.(); setTimeout(() => { if (id === current) holeBin(h.n % 9 + 1).catch(() => {}); }, 4000);
  }).catch(e => { console.error('karst', e); window.__canyonReady = -1; onReady?.(e); });
  window.__canyonReady = 0;
  return { trees: [], ready, anims: [(dt, clock) => { uTime.value = clock; }] };
}
const SH = { at: null };
// the sun's shadow: drawn when the ball has moved on, not every frame (nothing on the islands moves)
export function shade(renderer, sun, focus, sunDir) {
  if (!FR) return; const g = SH.at; if (g && Math.hypot(g.x - focus.x, g.z - focus.z) < 35 && g.sun.distanceToSquared(sunDir) < 1e-6) return;
  SH.at = { x: focus.x, z: focus.z, sun: sunDir.clone() }; sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(sunDir, 700); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
  const [X, Z] = FR.from(focus.x, focus.z); uSC.value.set(X, Z, BOX - 6); renderer.shadowMap.needsUpdate = true;
}
export function sky(time, weather) {   // the photographed sky as it is late in the morning, tinted for the rest
  uBaked.value = time === 'midday' ? 1 : 0; U.grey.value = weather === 'overcast' ? .9 : weather === 'haze' ? .35 : 0; uDay.value = ({ golden: .72, night: .045, morning: .92 }[time] || 1) * (weather === 'overcast' ? .7 : 1);
  U.tint.value.setRGB(...({ golden: [1.08, .84, .66], night: [.035, .05, .10] }[time] || [1, 1, 1])); if (dome) dome.visible = true; if (M) M.water.envMapIntensity = time === 'night' ? .03 : time === 'golden' ? .4 : .5;
}

/* ---------- the map and the lies ---------- */
const reg = (h, x, z) => { const D = h.field; if (!D.mDec) D.mDec = Uint8Array.from(atob(D.m), c => c.charCodeAt(0)); return D.mDec[Math.max(0, Math.min(D.nz - 1, Math.round((z - D.z0) / D.cell))) * D.nx + Math.max(0, Math.min(D.nx - 1, Math.round((x - D.x0) / D.cell)))]; };
export function mapPaint(T, h) {
  const C = { desert: '#8d8a78', rough: '#5d7d38', firstcut: '#67893d', fairway: '#74a848', fringe: '#7cb24b', green: '#97d163', tee: '#8bbb58', sand: '#fff3d0', waste: '#e6d9ba', beach: '#cdbb95', water: '#2fa9ad', void: '#39502c' }, sea = Number.isFinite(h.sea) ? h.sea : -h.frame.base;
  return (x, z) => { const s = T.surfaceAt(x, z); return s === 'water' ? (T.groundAt(x, z) < sea - 9 ? '#123f70' : T.groundAt(x, z) < sea - 2.5 ? '#1f8f9e' : C.water) : C[s] || C.rough; };
}
export const lieName = (h, x, z) => (reg(h, x, z) === 1 ? 'Limestone' : 'Rock');
