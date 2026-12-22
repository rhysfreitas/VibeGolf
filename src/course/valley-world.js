// The Lost Valley's world: one tableland of old sandstone, cracked along its joints and weathered, and the gorge the Great Falls have
// cut back through it, drawn once in its own axes (x east, y up from the old datum, z south) and turned into each hole's
// frame. The rock is one real 3D shape broken along its joints (tools/lostvalley/mesh.c), made light with distance for each
// hole ahead of time (bake.py -> assets/valley/); the hole's own ground is built here from the field the ball is played on.
// Far trees are cards photographed from the near ones (valley-plants.js, atlas.mjs). Same way of working as karst-world.js,
// and the same calls. The animals are scenery: long-necks by the lake, small two-legged ones, pterosaurs wheeling, and one on
// a pillar by the 6th tees that leaves with the round's first shot there (ptero-flight.js). Scanned rock and ground: Poly
// Haven (CC0). Uses the global THREE.
import { crownGeo, TINT } from './karst-plants.js';
import { puzzleGeo, fernGeo } from './valley-plants.js';
import { makeFlight } from './ptero-flight.js';
const AT = new URL('../../assets/valley/', import.meta.url).href, LIN = THREE.LinearSRGBColorSpace, raw = hex => new THREE.Color().setHex(hex, LIN);
export const SUN = { az: 222.5, el: 35.5 };                  // the afternoon sun the baked shade was worked out for
export const BOX = 190;                                      // the sun's shadow box, half its width
const uTime = { value: 0 }, uSC = { value: new THREE.Vector3() }, uBaked = { value: 1 }, uRot = { value: new THREE.Matrix3() }, uDay = { value: 1 };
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
const box4 = m => new THREE.Vector4(m.x0, m.y0, m.w, m.h);
function shared() {
  return SHARED ||= (async () => {
    const N = ['c1_d', 'c1_n', 'c2_d', 'c2_n', 'fg_d', 'rr_d', 'turf_d', 'leaf', 'frond', 'tuft', 'far', 'sky'], S1 = new Set(['c1_d', 'c2_d', 'fg_d', 'rr_d', 'leaf', 'frond', 'tuft', 'far', 'sky']);
    const [land, ...t] = await Promise.all([bin('land.bin'), ...N.map(n => tex(n, S1.has(n), !['leaf', 'frond', 'tuft', 'far', 'sky'].includes(n)))]);
    const S = { land, L: land.head, T: Object.fromEntries(N.map((n, i) => [n, t[i]])) }; S.gmask = maskTex(land, S.L.mask, 4); materials(S); return S;
  })().catch(e => { SHARED = null; throw e; });
}
export const preload = n => Promise.all([shared(), holeBin(n)]);

/* ---------- materials ---------- */
const uMask = { value: null }, uMB = { value: new THREE.Vector4() }, U = { tint: { value: new THREE.Color(1, 1, 1) }, grey: { value: 0 } };
// four sheets of soft noise in one picture, 64 lumps across; a look-up in place of a dozen
function noiseTex() {
  const n = 512, L = 64, d = new Uint8Array(n * n * 4); let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let c = 0; c < 4; c++) { const O = [[L, .55], [L * 2, .29], [L * 4, .16]].map(([m, w]) => { const a = new Float32Array(m * m); for (let i = 0; i < a.length; i++) a[i] = r(); return [m, w, a]; });
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; for (const [m, w, a] of O) { const fx = x / n * m, fy = y / n * m, i = Math.floor(fx), j = Math.floor(fy); let u = fx - i, q = fy - j; u = u * u * (3 - 2 * u); q = q * q * (3 - 2 * q); const A = a[j * m + i], B = a[j * m + (i + 1) % m], C = a[(j + 1) % m * m + i], D = a[(j + 1) % m * m + (i + 1) % m]; v += w * ((A * (1 - u) + B * u) * (1 - q) + (C * (1 - u) + D * u) * q); } d[(y * n + x) * 4 + c] = v * 255; } }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const NOISE = 'uniform sampler2D uN;\nfloat fb(vec2 p){return texture2D(uN,p/64.).r;}float vn(vec2 p){return texture2D(uN,p/64.).g;}\n';
const SUNV = new THREE.Vector3(-.55, .58, .60).normalize(), HAZE = new THREE.Color(0x94a4b1), uHaze = { value: HAZE.clone() };
function materials(S) {
  const { T } = S, L = S.L, nT = noiseTex(), gmb = { value: box4(L.mask) }, u = o => ({ value: o });
  const common = (sh, frag) => {
    Object.assign(sh.uniforms, { uN: u(nT), uM: uMask, uMB, uM2: u(S.gmask), uMB2: gmb, uT: u(T.turf_d), c1: u(T.c1_d), c1n: u(T.c1_n), c2: u(T.c2_d), c2n: u(T.c2_n), fg: u(T.fg_d), rr: u(T.rr_d), uTime, uSC, uBaked, uRot, uDay });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC;varying vec4 vC;varying vec3 vW;varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aC;\n#ifdef USE_INSTANCING\nvW=(instanceMatrix*vec4(position,1.)).xyz;vWN=normalize(mat3(instanceMatrix)*normal);\n#else\nvW=position;vWN=normal;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uM,uM2,uT,c1,c1n,c2,c2n,fg,rr;uniform vec4 uMB,uMB2;uniform mat3 uRot;uniform float uBaked,uTime,uDay;uniform vec3 uSC;varying vec4 vC;varying vec3 vW;varying vec3 vWN;float gAO=1.,gR=.95,gT=0.;vec3 gN=vec3(0.),gF=vec3(0.);\n' + NOISE).replace('#include <map_fragment>', frag)
      .replace('#include <output_fragment>', '{float vy=dot(normalize(vViewPosition),(viewMatrix*vec4(0.,1.,0.,0.)).xyz);outgoingLight+=vec3(.42,.50,.60)*gT*uDay*(.02+.38*pow(1.-max(vy,0.),4.));}\n#include <output_fragment>')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', '{normal=normalize(normal+(viewMatrix*vec4(uRot*(gN+gF),0.)).xyz);}')
      .replace('#include <aomap_fragment>', `float ao=vC.x*gAO,inb=smoothstep(uSC.z,uSC.z-22.,length(vW.xz-uSC.xy)),bs=mix(mix(1.,vC.y,uBaked),1.,inb),cs=uBaked*smoothstep(.50,.66,fb((vW.xz+vW.y*vec2(.92,-1.))*.0042+vec2(3.3,1.4)+uTime*vec2(.0020,.0008)));reflectedLight.directDiffuse*=(1.-.5*cs)*bs*mix(.7,1.,gAO);reflectedLight.directSpecular*=bs*smoothstep(.85,.3,gR);reflectedLight.indirectDiffuse*=ao*1.35;reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.105,.10,.085)*(1.-vC.x)*uDay;reflectedLight.indirectSpecular*=ao;`);
  };
  // tepui quartzite: pink-grey, cut by straight joints, black with algae where water runs and on every old top
  const rock = new THREE.MeshStandardMaterial({ roughness: .93, envMapIntensity: 0 }); rock.onBeforeCompile = sh => common(sh, `
 vec3 wn=normalize(vWN);float dist=length(vViewPosition);vec3 fn=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(fn,wn)<0.)fn=-fn;gF=(fn-wn)*.75;vec3 gn=normalize(wn+gF);vec3 an=pow(abs(gn),vec3(5.));an/=an.x+an.y+an.z;
 vec2 ux=vec2(vW.z,vW.y),uz=vec2(vW.x,vW.y),uy=vW.xz;
 #define T3(t,s) (texture2D(t,ux/s).rgb*an.x+texture2D(t,uz/s+.37).rgb*an.z+texture2D(t,uy/s).rgb*an.y)
 float h=abs(gn.x)>abs(gn.z)?vW.z:vW.x;h+=.35*(vW.x+vW.z);float wall=smoothstep(.62,.3,gn.y);
 vec3 a=T3(c1,vec2(21.,24.)),b=T3(c2,vec2(26.,17.));float sel=smoothstep(.40,.60,fb(vec2(h*.014,vW.y*.028)+4.));
 vec3 t=mix(a*vec3(.80,.74,.74),b*vec3(1.35,1.42,1.65),sel*.85);float L=dot(t,vec3(.35,.5,.15));
 t=mix(t,t*(.5+1.05*T3(c1,vec2(5.1,5.7)).g),smoothstep(90.,10.,dist)*.65);
 t=mix(vec3(L),t,.42)*vec3(1.05,.955,.93);                                                            // the scans are oranger than Roraima
 float fresh=smoothstep(.56,.72,fb(vec2(h*.026+9.,vW.y*.034)));t=mix(t,vec3(1.28,.86,.72)*(L*.95+.03),fresh*.62*wall);                // pink-red where a block has come away
 
 float s1=fb(vec2(h*.26,vW.y*.014)),s2=fb(vec2(h*.85+3.,vW.y*.02+5.)),s3=fb(vec2(h*.045,vW.y*.02+2.));
 float dk=smoothstep(.46,.64,s1)*smoothstep(.28,.52,s3)+.6*smoothstep(.58,.74,s2);{float fz=smoothstep(500.,1500.,dist);dk=mix(dk,smoothstep(.42,.7,fb(vec2(h*.018,vW.y*.006)))*.8,fz);t=mix(t,vec3(.42,.35,.33),fz*.6);}t*=mix(vec3(1.),vec3(.23,.235,.25),clamp(dk,0.,1.)*.86*wall);
 float un=smoothstep(.0,-.4,gn.y);t=mix(t,t*vec3(1.25,.80,.52),un*.6);
 float top=smoothstep(.55,.85,gn.y);vec3 bl=vec3(.052,.054,.056)*(.35+1.7*T3(c1,vec2(9.,9.)).g)+.10*vec3(.5,.55,.42)*pow(texture2D(uT,vW.xz/6.).g,2.);t=mix(t,bl,top*.88);
 float moss=smoothstep(.50,.72,fb(vec2(h*.10,vW.y*.06)+17.))*smoothstep(-.1,.5,wn.y);t=mix(t,vec3(.048,.078,.022)*(.6+1.2*L),moss*.55*step(vW.y,70.));
 float zn=fb(vec2(h*.009+70.,vW.y*.012));t*=mix(vec3(.62,.63,.67),vec3(1.12,1.05,.98),smoothstep(.32,.62,zn));t*=smoothstep(-31.,-14.,vW.y)*.4+.6;
 float ju=smoothstep(.35,.6,vC.z*step(-.1,wn.y)+.4*(fb(vW.xz*.22)-.5));vec3 jc=mix(vec3(.026,.046,.012),vec3(.062,.088,.022),fb(vW.xz*.31))*(.55+.9*texture2D(uT,vW.xz/3.7).g);t=mix(t,jc,ju*.9);
 diffuseColor.rgb*=pow(t,vec3(1.1))*.98;gAO=mix(.68,1.,smoothstep(.10,.42,L));gR=mix(.94,.62,clamp(dk*wall,0.,1.)*.7);
 vec3 nx=texture2D(c1n,ux/vec2(21.,24.)).xyz*2.-1.,nz=texture2D(c1n,uz/vec2(21.,24.)+.37).xyz*2.-1.,ny=texture2D(c1n,uy/9.).xyz*2.-1.;vec3 nx2=texture2D(c2n,ux/vec2(8.,6.)).xyz*2.-1.,nz2=texture2D(c2n,uz/vec2(8.,6.)).xyz*2.-1.;
 float nk=smoothstep(900.,60.,dist);gN=(vec3(0.,nx.y+nx2.y*.6,nx.x+nx2.x*.6)*an.x+vec3(nz.x+nz2.x*.6,nz.y+nz2.y*.6,0.)*an.z+vec3(ny.x,0.,ny.y)*an.y)*(1.0*nk+.25)*(1.-ju*.6);`);
  const rockFar = new THREE.MeshStandardMaterial({ roughness: .95, envMapIntensity: 0 }); rockFar.onBeforeCompile = sh => { rock.onBeforeCompile(sh); sh.fragmentShader = sh.fragmentShader.replace('gAO=mix(.68,1.,', 'diffuseColor.rgb*=mix(vec3(.50,.45,.46),vec3(.62,.60,.62),ju);gAO=mix(.68,1.,'); };
  // everything you walk on: valley floor, gorge gravel, the slab's stone, the bare black tabletop, and the golf where the distances say
  const ground = new THREE.MeshStandardMaterial({ roughness: .96, envMapIntensity: 0 }); ground.onBeforeCompile = sh => common(sh, ` vec2 p=vec2(vW.x,-vW.z);vec4 m;vec2 q1=(p-uMB.xy)/uMB.zw;if(q1.x>.004&&q1.x<.996&&q1.y>.004&&q1.y<.996)m=texture2D(uM,q1);else m=texture2D(uM2,(p-uMB2.xy)/uMB2.zw);m=(.5-m)*16.;float fF=m.r,fG=m.g,fB=m.b,kf=step(vC.z,.16),tarD=mix(9.,m.a,kf),watD=mix(m.a,9.,kf);
 float dist=length(vViewPosition),n1=fb(p*.16),n2=fb(p*1.3),aa=max(fwidth(p.x)+fwidth(p.y),.05)*.6,near1=smoothstep(60.,8.,dist),sl=1.-normalize(vWN).y;
 float kd=vC.z,isTop=smoothstep(.85,.95,kd),isSlab=smoothstep(.5,.6,kd)*(1.-isTop),isBed=smoothstep(.2,.3,kd)*(1.-smoothstep(.4,.5,kd)),fl=1.-smoothstep(.1,.2,kd);
 vec3 fgt=texture2D(fg,p/4.7).rgb,rrt=texture2D(rr,p/6.3).rgb,cr=texture2D(c1,p/11.).rgb,cr2=texture2D(c1,p/3.7+.3).rgb;float crL=dot(mix(cr,cr2,.4),vec3(.33));
 // valley floor: ferns and horsetails, leaf litter, wet red earth
 vec3 fern=mix(vec3(.052,.082,.022),vec3(.115,.128,.040),fb(p*.19+3.))*(.35+1.2*texture2D(uT,p/2.3).g)*mix(1.,.5+texture2D(uT,p/.6).g,near1);vec3 dirt=fgt*vec3(.62,.44,.32);float dm=smoothstep(.52,.68,fb(p*.075+40.)*.8+.22*n2);vec3 floorc=mix(fern,dirt,dm*.75);
 vec3 grav=rrt*vec3(1.35,1.12,.98)*(.8+.5*n1);grav=mix(grav,vec3(.50,.42,.36)*(.4+1.1*rrt.g),smoothstep(.45,.65,fb(p*.06+8.)));grav=mix(grav,fern*.8,smoothstep(.55,.7,fb(p*.09+21.))*.75);
 // bare old rock: black, blocky along two sets of joints, pools and scrub in the low places
 vec2 jl=vec2(p.x*1.0353,p.y-p.x*.268);vec2 jw=jl+1.2*vec2(fb(p*.11)-.5,fb(p*.11+9.)-.5);vec2 g1=abs(fract(jw/vec2(7.3,9.1))-.5)*vec2(7.3,9.1),g2=abs(fract(jw/vec2(23.,31.)+.3)-.5)*vec2(23.,31.);float jd=min(3.65-g1.x,4.55-g1.y),jd2=min(11.5-g2.x,15.5-g2.y);float jn=max(smoothstep(.16+aa,.02,jd)*.7,smoothstep(.55+aa,.1,jd2));
 float cellv=fract(sin(dot(floor(jw/vec2(7.3,9.1)+.5),vec2(12.9898,78.233)))*43758.5453);vec3 blk=mix(vec3(.060,.060,.062),vec3(.17,.14,.13),smoothstep(.5,.85,cellv*.55+n1*.5))*(.35+1.9*crL);blk=mix(blk,vec3(.10,.12,.06)*(.4+1.2*texture2D(uT,p/3.1).g),.35*smoothstep(.4,.65,fb(p*.31)));blk*=1.-.75*jn;float scr=smoothstep(.66,.78,fb(p*.055+61.)+.12*n2);blk=mix(blk,fern*.75,max(scr*.6,jn*.15));
 vec3 slb=mix(vec3(.25,.195,.18),vec3(.105,.095,.093),smoothstep(.4,.65,fb(p*.08+5.)))*(.45+1.3*crL);slb*=1.-.6*jn;slb=mix(slb,fern*.8,max(scr*.7,.3*jn));
 vec3 nat=floorc*fl+grav*isBed+blk*isTop+slb*isSlab;nat=mix(nat,mix(slb,blk,.4)*.8,smoothstep(.25,.5,sl)*(1.-isBed));gR=mix(.96,.72,isTop*.7);
 float tA=texture2D(uT,p/1.7).g,tB=texture2D(uT,p/.43+.3).g,tC=texture2D(uT,p/9.1).g,tD=texture2D(uT,p/.21+.6).g,vn1=smoothstep(14.,2.,dist);float blade=mix(1.,.30+tB*1.4,near1)*mix(1.,.40+tD*1.2,vn1)*mix(1.,.62+tA*.76,smoothstep(160.,20.,dist))*(.86+.28*tC);
 vec3 rough=vec3(.060,.098,.022)*(.45+1.1*tA)*(.8+.45*n1)*mix(1.,.55+tB*.9,near1);rough=mix(rough,vec3(.13,.13,.045)*(.5+tA),smoothstep(.5,.75,fb(p*.23+5.))*.35);
 float mow=smoothstep(-.12,.12,sin((p.x*.966+p.y*.259)*3.14159/6.2)),mow2=smoothstep(-.1,.1,sin(p.y*3.14159/6.2));
 vec3 fair=mix(vec3(.056,.120,.020),vec3(.084,.162,.027),mow)*mix(.96,1.04,mow2)*blade*(.90+.2*n1);
 vec3 grn=mix(vec3(.092,.188,.036),vec3(.106,.208,.042),smoothstep(-.1,.1,sin(p.x*3.14159/1.5)))*(.93+.14*tA)*mix(1.,.62+tB*.76,near1)*mix(1.,.50+tD*1.0,vn1);vec3 coll=vec3(.086,.158,.024)*blade;
 float wet=smoothstep(2.6,-.2,watD+1.4*(n1-.5))*(1.-isTop*.5);nat*=mix(vec3(1.),vec3(.40,.36,.32),wet);gR=mix(gR,.4,wet);
 float tEdge=min(fF-4.6,fG-4.6)+2.2*(fb(p*.42)-.5)*2.+.9*(n2-.5);vec3 c=nat;float w=smoothstep(.55,-.55,tEdge);c=mix(c,rough,w);
 float cut=smoothstep(aa,-aa,fF);c=mix(c,fair,cut);c*=1.-.30*smoothstep(.55,0.,abs(fF-.28))*(1.-cut)*w;float ap=smoothstep(aa,-aa,fG-2.6);c=mix(c,coll,ap);float gr=smoothstep(aa,-aa,fG);c=mix(c,grn,gr);c*=1.-.18*smoothstep(.3,0.,abs(fG-.12));
 float steep=smoothstep(.10,.22,sl)*(1.-cut)*(1.-ap);c=mix(c,mix(slb,rough,.35),steep*w*.8);
 float bk=smoothstep(aa,-aa,fB);vec3 sb=vec3(.44,.345,.285)*(.70+.6*rrt.g)*(.95+.07*sin((p.x*.6+p.y)*16.)*near1);c=mix(c,vec3(.024,.044,.009),smoothstep(.62,.12,fB)*(1.-bk)*.85);c=mix(c,sb,bk);gAO*=mix(1.,.5,smoothstep(-.9,.05,fB)*bk);gR=mix(gR,.96,max(w,bk));
 float tr=smoothstep(.12,-.12,tarD+.5*(n2-.5))*fl;c=mix(c,vec3(.006,.0055,.005),tr);gR=mix(gR,.16,tr);gT=tr;c*=1.-.6*smoothstep(1.2,0.,tarD)*(1.-tr)*fl;
 diffuseColor.rgb*=c;vec3 k=(texture2D(c1n,p/4.7).xyz*2.-1.)*(1.-w)*.9+(texture2D(c1n,p/11.).xyz*2.-1.)*(1.-w)*(isTop+isSlab)*1.4+(vec3(tA,tB,0.)-.5)*vec3(.55,.55,0.)*w*near1*(1.-.8*gr)*(1.-bk);k*=1.-tr;gN=vec3(k.x,0.,-k.y)*.62;`);
  // blackwater: tea-brown to black, the sky lying on it. vK: 0 the river, .5 the lake, 1 the river on the tabletop
  const water = new THREE.ShaderMaterial({ transparent: true, toneMapped: false, uniforms: { uN: { value: nT }, uM: uMask, uMB, uM2: { value: S.gmask }, uMB2: gmb, uRot, uDay, uTime, sun: { value: SUNV }, hz: uHaze }, vertexShader: 'attribute vec4 aC;uniform mat3 uRot;varying vec3 vW;varying vec3 vV;varying float vK;void main(){vW=position;vK=aC.z;vec4 w=modelMatrix*vec4(position,1.);vV=transpose(uRot)*(w.xyz-cameraPosition);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vW;varying vec3 vV;varying float vK;uniform sampler2D uM,uM2;uniform vec4 uMB,uMB2;uniform vec3 sun,hz;uniform float uDay,uTime;\n${NOISE}
 void main(){vec2 p=vW.xz;vec3 V=vV;float D=length(V);V/=D;float riv=step(vK,.2),pool=smoothstep(-1015.,-1060.,vW.z)*riv,e=.35,f=(1.+pool)/(1.+D*.008);vec2 fl=vec2(uTime*.10,uTime*.16);
 #define HH(o) (vn((p+(o))*.33+3.+fl)+.5*vn((p+(o))*.93-fl*1.7)+.25*vn((p+(o))*2.3+fl*2.))
 float h0=HH(vec2(0.));vec3 N=normalize(vec3((h0-HH(vec2(e,0.)))*.34*f,1.,(h0-HH(vec2(0.,e)))*.34*f));float F=.03+.97*pow(1.-max(dot(-V,N),0.),5.);vec3 r=reflect(V,N);r.y=abs(r.y);
 vec3 s=mix(vec3(.62,.66,.66),vec3(.20,.34,.52),smoothstep(0.,.55,r.y));s=mix(s,vec3(.20,.17,.15),riv*.55*smoothstep(.9,.25,r.y));float gl=pow(max(dot(r,sun),0.),260.)*2.5*uDay;
 vec2 q=vec2(p.x,-p.y),q1=(q-uMB.xy)/uMB.zw;float d=q1.x>.004&&q1.x<.996&&q1.y>.004&&q1.y<.996?texture2D(uM,q1).a:texture2D(uM2,(q-uMB2.xy)/uMB2.zw).a;d=mix(-5.,(.5-d)*16.,riv);vec3 deep=mix(vec3(.115,.050,.016),vec3(.014,.009,.006),smoothstep(-.5,-6.,d));vec3 c=mix(deep,s,F*.9)+gl;
 float nf=smoothstep(-1130.,-1192.,vW.z)*riv*step(1400.,vW.x);float fo=smoothstep(.62-.34*nf,.80-.2*nf,fb(p*.55+h0*.6+fl)*.6+fb(p*1.7-fl*2.)*.4)*(.12*riv+.88*nf);fo=max(fo,smoothstep(-1.,.4,d)*smoothstep(.5,.66,fb(p*1.3+fl))*.4*riv);c=mix(c,vec3(.80,.80,.76),clamp(fo,0.,.9))*uDay;
 float al=clamp(smoothstep(1.2,-1.4,d)*.9+F,0.,1.);if(d>4.5)discard;c=mix(c,hz*hz,smoothstep(260.,4300.,D));gl_FragColor=vec4(pow(max(c,0.),vec3(1./2.2)),al);}` });
  dome = new THREE.Mesh(new THREE.SphereGeometry(9000, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { t: { value: T.sky }, rot: { value: .30 }, tint: U.tint, grey: U.grey, sun: { value: SUNV }, uBaked, uDay }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D t;uniform float rot,grey,uBaked,uDay;uniform vec3 tint,sun;varying vec3 d;void main(){vec3 n=normalize(d);float u=fract(atan(n.x,-n.z)/6.28318+rot),v=acos(clamp(n.y,-1.,1.))/3.14159*2048./1100.;vec4 q=textureGrad(t,vec2(u,1.-min(v,.93)),vec2(.0004,0.),vec2(0.,.0009));vec3 c=q.rgb;float g=dot(c,vec3(.3,.6,.1));c=mix(vec3(g),c,.96)*vec3(.98,1.,1.);float s=max(dot(n,sun),0.);c+=uBaked*(vec3(.30,.20,.09)*pow(s,5.)+vec3(.3,.22,.12)*pow(s,40.));c=mix(c,vec3(.72,.72,.68),smoothstep(.16,-.01,n.y)*.8);c=mix(c,vec3(.50+.25*g),grey)*tint;gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}' }));
  dome.renderOrder = -5; dome.frustumCulled = false; dome.geometry.userData.keep = true;
  // leaves: lit by the way the crown faces, dark inside, a little sun coming through
  const leafy = (map, o = {}) => { const m = new THREE.MeshStandardMaterial({ map, alphaTest: .42, side: THREE.DoubleSide, roughness: .85, envMapIntensity: 0, ...o }); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uSC, uBaked });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float sh;attribute vec2 lit;varying float vS;varying vec2 vL;varying vec2 vX;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=sh;vL=lit;vX=(instanceMatrix*vec4(position,1.)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS;varying vec2 vL;varying vec2 vX;uniform vec3 uSC;uniform float uBaked;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;').replace('#include <aomap_fragment>', 'float inb=smoothstep(uSC.z,uSC.z-22.,length(vX-uSC.xy)),bs=mix(mix(1.,vL.y,uBaked),1.,inb);reflectedLight.directSpecular*=.3;reflectedLight.directDiffuse*=vS*bs;reflectedLight.indirectDiffuse*=vS*(.35+.75*vL.x);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.16,.20,.03)*bs*vS*uBaked;'); }; return m; };
  // a far tree: one card that turns to the camera, with the picture taken nearest to the height you see it from
  const far = new THREE.MeshStandardMaterial({ map: T.far, alphaTest: .45, roughness: 1, envMapIntensity: 0 });
  far.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uSC, uBaked });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 lit;varying vec3 vL;varying vec2 vK;varying vec3 vUp;').replace('#include <uv_vertex>', '')
      .replace('#include <begin_vertex>', `float kd=floor(lit.z*255.+.5),s0=length(instanceMatrix[0].xyz);vec3 transformed=vec3(0.,kd<3.5?.58:kd<4.5?.50:.60,0.);vK=position.xy;`)
      .replace('#include <project_vertex>', `vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(transformed,1.);vUp=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz);float hs=(kd<3.5?1.42:kd<4.5?.56:.80)*s0,ds=length(mvPosition.xyz),el=dot(vUp,-mvPosition.xyz/ds);float row=el<.30?0.:el<.72?1.:2.;
 vUv=vec2((kd+.5+position.x*.497)/6.,(2.-row+.5+position.y*.497)/3.);vL=vec3(lit.xy,length((instanceMatrix*vec4(0.,0.,0.,1.)).xz-uSCv.xy)<uSCv.z-12.?1.:0.);mvPosition.xyz*=1.-min(.5,hs*.45/ds);mvPosition.xy+=position.xy*hs;gl_Position=projectionMatrix*mvPosition;`).replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=vec3(0.,0.,1.);').replace('varying vec2 vK;', 'varying vec2 vK;uniform vec3 uSCv;');
    sh.uniforms.uSCv = uSC;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;varying vec2 vK;varying vec3 vUp;uniform float uBaked;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vec3(vK*.95,sqrt(max(.05,1.-dot(vK,vK))))+vUp*.45);vec3 geometryNormal=normal;')
      .replace('#include <aomap_fragment>', 'float bs=mix(mix(1.,vL.y,uBaked),1.,vL.z);reflectedLight.directSpecular*=0.;reflectedLight.directDiffuse*=bs;reflectedLight.indirectDiffuse*=(.6+.6*vL.x);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.16,.20,.03)*bs*uBaked;'); };
  const depth = map => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .42, side: THREE.DoubleSide });
  const tuft = new THREE.MeshStandardMaterial({ map: T.tuft, alphaTest: .35, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0, color: raw(0x9dab62) }); tuft.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;'); };
  M = { rock, rockFar, ground, water, leaf: leafy(T.leaf, { color: new THREE.Color(0xc6b98f) }), frond: leafy(T.frond, { color: new THREE.Color(0x6f8a45) }), puz: leafy(null, { alphaTest: 0, color: new THREE.Color(0x5d7440).convertSRGBToLinear() }), leafD: depth(T.leaf), frondD: depth(T.frond), trunk: new THREE.MeshStandardMaterial({ color: new THREE.Color(0x3f3228).convertSRGBToLinear(), roughness: .95, envMapIntensity: 0, side: THREE.DoubleSide }), far, tuft, plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, envMapIntensity: 0, side: THREE.DoubleSide }) };
  // jungle to the horizon, and the tabletop carried on
  const land = hex => { const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).convertSRGBToLinear(), roughness: 1, envMapIntensity: 0 }); m.onBeforeCompile = sh => { sh.uniforms.uN = u(nT); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;\n' + NOISE).replace('#include <map_fragment>', 'float a=fb(vW.xz*.05),b=fb(vW.xz*.013),c2=fb(vW.xz*.0021);diffuseColor.rgb*=(.35+1.3*a)*mix(vec3(.75,.85,.8),vec3(1.25,1.1,.8),b)*(.7+.6*c2);'); }; return m; };
  M.jungle = land(0x3d4a26); M.table = land(0x565a45);
  // falling water: sheets hung a little off the lip, tearing into spray toward the foot
  M.fall = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, uniforms: { uN: u(nT), hz: uHaze, uTime, uDay }, vertexShader: 'attribute float wd;varying vec2 vU;varying float vD,vZ;void main(){vU=uv;vD=wd;vec4 w=modelViewMatrix*vec4(position,1.);vZ=length(w.xyz);gl_Position=projectionMatrix*w;}',
    fragmentShader: `varying vec2 vU;varying float vD,vZ;uniform vec3 hz;uniform float uTime,uDay;\n${NOISE}
 void main(){float x=vU.x,y=vU.y-uTime*13.;float a=fb(vec2(x*.55,y*.035)),b=fb(vec2(x*1.9+7.,y*.06+a*1.5)),c=fb(vec2(x*4.7,y*.13+3.));float H=vU.y/110.;float br=smoothstep(.30,.62,fb(vec2(x*.085+4.,1.7))+.1);float al=mix(smoothstep(.34,.62,a*.6+b*.5),smoothstep(.40,.70,b*.6+c*.5),clamp(H*1.2,0.,1.));al*=mix(.55,1.,br)*(1.-.35*H);float ed=smoothstep(0.,1.6,min(x,vD-x));al*=ed;al=max(al,.82*ed*smoothstep(.44,.60,fb(vec2(x*.11+9.,y*.006))));al=clamp(al*1.3,0.,.97);
 vec3 col=mix(vec3(.55,.56,.56),vec3(.98,.95,.88),clamp(b*.9+c*.5-.15,0.,1.))*mix(.25,1.,uDay);col=mix(col,hz,smoothstep(260.,4300.,vZ)*.8);gl_FragColor=vec4(col,al);}` });
  M.mist = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uN: u(nT), uTime, uDay }, vertexShader: 'attribute vec4 at;attribute float op;uniform float uTime;varying vec2 vU;varying float vO,vI;void main(){vI=at.x+at.z;vU=position.xy;vec4 w=modelViewMatrix*vec4(at.xyz+vec3(3.*sin(uTime*.11+vI),1.6*sin(uTime*.17+vI*2.),0.),1.);vO=op*smoothstep(4.,at.w*.9,-w.z);w.xy+=position.xy*vec2(.75,.5)*at.w;gl_Position=projectionMatrix*w;}',
    fragmentShader: `varying vec2 vU;varying float vO,vI;uniform float uTime,uDay;\n${NOISE}\nvoid main(){float q=max(0.,1.-length(vU)),n=fb(vU*1.6+vec2(vI,uTime*.05));gl_FragColor=vec4(vec3(.95,.93,.89)*mix(.2,1.,uDay),vO*pow(q,1.5)*(.35+1.3*n));}` });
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
const TABLES = [[-1000, -900, 0, 2.2, 1.3], [300, -1500, 1, 2.6, 1], [1500, -1300, 2, 2.4, .9], [2700, -600, 0, 2.6, 1], [-2200, 500, 1, 3.2, 1], [3700, 900, 2, 3.4, 1], [900, -3100, 0, 4, 1.1], [-1700, -2300, 2, 4, 1], [2900, -2600, 1, 4, 1], [-600, 3300, 0, 4, .9], [1400, 3200, 2, 3.6, 1.1], [3000, 2700, 1, 3.6, 1], [620, -2100, 3, 1.7, 1.1], [2050, -1900, 3, 1.9, 1.1], [-500, -1450, 3, 1.5, 1]];
function beyond(S, group) {   // the country past the valley: jungle to the horizon and more tables, all cut by the same joints
  FARG ||= S.L.far.map(c => { const g = unpack(S.land, c); g.userData.keep = true; return g; });
  FARG.forEach((g, k) => { const L = TABLES.filter(t => t[2] === k), q = inst(g, M.rockFar, L.length, 'far'); L.forEach((t, j) => { D0.position.set(t[0], 2, -t[1]); D0.rotation.set(0, (Math.round(t[0] * 7 + t[1]) & 1) * Math.PI, 0); D0.scale.set(t[3], t[3] * t[4], t[3]); D0.updateMatrix(); q.setMatrixAt(j, D0.matrix); }); group.add(q); });
  const pl = (x0, x1, y0, y1, z, m) => { const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, z, -(y0 + y1) / 2), q = new THREE.Mesh(g, m); q.name = 'plain'; q.receiveShadow = true; group.add(q); };
  pl(-8000, 9000, -8000, 3, 6.4, M.jungle); pl(-8000, -900, 3, 9000, 6.4, M.jungle); pl(2600, 9000, 3, 9000, 6.4, M.jungle); pl(-900, 3, 3, 2600, 79, M.table); pl(1757, 2600, 3, 2600, 79, M.table); pl(3, 1757, 1717, 2600, 79, M.table);
}
function buildGround(h, T, F, fr, group) {   // the hole's own ground: the field the ball is played on, fine where it is mown
  const D = h.field, Lt = F.head.light, lt = view(F, Uint8Array, Lt.o, Lt.nx * Lt.nz * 2), nx = D.nx, nz = D.nz, Y = new Float32Array(nx * nz), dr = view(F, Uint8Array, F.head.draw, nx * nz), B = 8, bx = Math.ceil((nx - 1) / B), bz = Math.ceil((nz - 1) / B), st = new Uint8Array(bx * bz);
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) Y[k] = T.groundAt(D.x0 + i * D.cell, D.z0 + j * D.cell);
  const fine = c => ['green', 'fringe', 'tee', 'sand'].includes(D.codes[c]), mown = c => { const n = D.codes[c]; return n !== 'desert' && n !== 'void' && n !== 'water' && n !== 'waste'; }, L = [...h.line, ...Object.values(h.tees)];
  const near = (x, z) => { let m = 1e9; for (let i = 1; i < h.line.length; i++) { const [ax, az] = h.line[i - 1], [cx, cz] = h.line[i], ex = cx - ax, ez = cz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))); m = Math.min(m, Math.hypot(x - ax - ex * t, z - az - ez * t)); } for (const [ax, az] of L) m = Math.min(m, Math.hypot(x - ax, z - az)); return m; };
  for (let v = 0; v < bz; v++) for (let u = 0; u < bx; u++) { let g = false, m2 = false, mix = false, any = false; const d0 = dr[v * B * nx + u * B]; for (let j = v * B; j <= Math.min(nz - 1, v * B + B); j++) for (let i = u * B; i <= Math.min(nx - 1, u * B + B); i++) { const k = j * nx + i; if (fine(D.s[k])) g = true; else if (mown(D.s[k])) m2 = true; if (dr[k] !== d0) mix = true; if (dr[k] < 9) any = true; }
    const d = near(D.x0 + (u + .5) * B * D.cell, D.z0 + (v + .5) * B * D.cell); st[v * bx + u] = !any ? 0 : g || mix ? 1 : m2 || d < 60 ? 2 : 4; }
  const G0 = 7; for (let V = 0; V < bz; V += G0) for (let W = 0; W < bx; W += G0) {
    const P = [], N = [], C = [], I = [];
    for (let v = V; v < Math.min(bz, V + G0); v++) for (let u = W; u < Math.min(bx, W + G0); u++) {
      const s = st[v * bx + u]; if (!s) continue; const n = B / s, b = P.length / 3, sk = [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([a, c]) => { const q = (v + c) * bx + u + a; return u + a >= 0 && u + a < bx && v + c >= 0 && v + c < bz && st[q] !== s; }), ks = [];
      const put = (i, j, dy) => { const ii = Math.min(nx - 1, i), jj = Math.min(nz - 1, j), k = jj * nx + ii, x = D.x0 + ii * D.cell, z = D.z0 + jj * D.cell, y = Y[k], g = (a, c) => { const q = Math.max(0, Math.min(nz - 1, jj + c)) * nx + Math.max(0, Math.min(nx - 1, ii + a)); return dr[q] === dr[k] || Math.abs(Y[q] - y) < 2.5 ? Y[q] : y; };
        const gx = (g(1, 0) - g(-1, 0)) / (2 * D.cell), gz = (g(0, 1) - g(0, -1)) / (2 * D.cell), l = Math.hypot(gx, 1, gz), [X, Zz] = fr.from(x, z), [ax, az] = fr.dirFrom(-gx / l, -gz / l), q = Math.min(Lt.nz - 1, Math.round(jj / 2)) * Lt.nx + Math.min(Lt.nx - 1, Math.round(ii / 2));
        P.push(X, y + fr.base - dy, Zz); N.push(ax * 127, 127 / l, az * 127, 0); C.push(lt[q], lt[Lt.nx * Lt.nz + q], dr[k] * 85, 255); return k; };
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) ks.push(put(u * B + i * s, v * B + j * s, 0));
      const quad = q => { const r = dr[ks[q[0]]]; if (r > 8 || q.some(e => dr[ks[e]] !== r)) return false; const y = q.map(e => Y[ks[e]]); return Math.max(...y) - Math.min(...y) < 5 * s; };
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, c = a + 1, d = a + n + 1, e = d + 1; if (quad([a, c, d, e])) I.push(b + a, b + d, b + c, b + c, b + d, b + e); }
      const edge = (f, side) => { if (!sk[side]) return; let p0 = -1, k0 = 0; for (let t = 0; t <= n; t++) { const [i, j] = f(t), top = j * (n + 1) + i, k = ks[top], lo = P.length / 3; put(u * B + i * s, v * B + j * s, .7); if (t && dr[k] < 9 && dr[k0] < 9 && dr[k0] === dr[k] && Math.abs(Y[k] - Y[k0]) < 4) I.push(b + p0, b + top, lo, b + p0, lo, lo - 1, b + p0, lo, b + top, b + p0, lo - 1, lo); p0 = top; k0 = k; } };
      edge(t => [t, 0], 0); edge(t => [t, n], 1); edge(t => [0, t], 2); edge(t => [n, t], 3);
    }
    if (I.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(N), 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(C), 4, true)); g.setIndex(I); const q = new THREE.Mesh(g, M.ground); q.receiveShadow = true; q.castShadow = true; q.name = 'field'; group.add(q); }
  }
}
let SHAPES = null;
const quadGeo = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 1, 2, 2, 1, 3]); return g; };
const bill = (u0, u1) => { const P = [], V = [], N = [], I = []; for (let k = 0; k < 2; k++) { const a = k / 2 * Math.PI, c = Math.cos(a) * .75, s = Math.sin(a) * .75, b = P.length / 3; P.push(-c, 0, -s, c, 0, s, -c, 1, -s, c, 1, s); V.push(u0, 0, u1, 0, u0, .99, u1, .99); for (let q = 0; q < 4; q++) N.push(0, 1, 0); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.userData.keep = true; return g; };
function plant(F, group, coarse) {
  SHAPES ||= { crown: [1, 2, 3].map(s => crownGeo(110, .34, s)), puz: puzzleGeo(), fern: fernGeo(), tuft: [0, 1, 2, 3].map(k => bill(k / 4 + .002, k / 4 + .248)) };
  const col = new THREE.Color(), rows = k => { const Q = F.head.props[k], n = Q.n, q = view(F, Uint16Array, Q.o, n * 7); return Array.from({ length: n }, (_, i) => ({ x: Q.p[0] + q[i] / 20, y: Q.p[1] + q[n + i] / 50, z: -(Q.p[2] + q[2 * n + i] / 20), s: q[3 * n + i] / 1000, r: q[4 * n + i] / 1000, k: q[5 * n + i], a: q[6 * n + i] >> 8, u: q[6 * n + i] & 255 })); };
  const some = (g0, m, L, name, set, o = {}) => { if (!L.length) return; const g = g0.clone(), lt = new Uint8Array(L.length * 2), q = inst(g, m, L.length, name); L.forEach((p, i) => { set(p, i); D0.updateMatrix(); q.setMatrixAt(i, D0.matrix); if (o.tint) q.setColorAt(i, col.setHSL(...TINT(i))); lt[i * 2] = p.a; lt[i * 2 + 1] = p.u; }); g.setAttribute('lit', new THREE.InstancedBufferAttribute(lt, 2, true)); g.userData.keep = false; q.castShadow = !!o.cast; q.receiveShadow = true; if (o.depth) q.customDepthMaterial = o.depth; group.add(q); return q; };
  const tall = i => .85 + .75 * ((i * 31 % 17) / 17), T1 = rows('tree');
  SHAPES.crown.forEach((g, k) => some(g, M.leaf, T1.filter((_, i) => i % 3 === k), 'crown', (p, i) => { D0.position.set(p.x, p.y - .3, p.z); D0.rotation.set(0, p.r, 0); D0.scale.set(p.s, p.s * tall(i), p.s); }, { tint: 1, cast: 1, depth: M.leafD }));
  const pset = p => { D0.position.set(p.x, p.y - .3, p.z); D0.rotation.set(0, p.r, 0); D0.scale.setScalar(p.s); };
  for (const [nm, m, d] of [['puz', M.puz, null], ['fern', M.frond, M.frondD]]) { const L = rows(nm); some(SHAPES[nm].fronds, m, L, nm, pset, { cast: 1, depth: d }); some(SHAPES[nm].trunk, M.trunk, L, 'trunk', pset, { cast: 1 }); }
  { const A = rows('far'); if (A.length) { const g = quadGeo(), l = new Uint8Array(A.length * 4), q = inst(g, M.far, A.length, 'cards'), leaf = new THREE.Color(0xc6b98f), one = [new THREE.Color(.62, .60, .56), new THREE.Color(.95, .92, .85)]; A.forEach((p, i) => { D0.position.set(p.x, p.y - .3, p.z); D0.rotation.set(0, 0, 0); D0.scale.setScalar(p.s * (p.k < 4 ? 1.08 : 1)); D0.updateMatrix(); q.setMatrixAt(i, D0.matrix); q.setColorAt(i, p.k < 4 ? col.setHSL(...TINT(i)).multiply(leaf) : one[p.k - 4]); l.set([p.a, p.u, p.k, 255], i * 4); }); g.setAttribute('lit', new THREE.InstancedBufferAttribute(l, 4, true)); q.receiveShadow = true; group.add(q); } }
  const G = rows('tuft').filter((_, i) => !coarse || i % 3); SHAPES.tuft.forEach((g, k) => { const L = G.filter(p => p.k === k); if (!L.length) return; const q = inst(g, M.tuft, L.length, 'tuft'); L.forEach((p, i) => { D0.position.set(p.x, p.y, p.z); D0.rotation.set(0, p.r, 0); D0.scale.setScalar(p.s * .6); D0.updateMatrix(); q.setMatrixAt(i, D0.matrix); }); q.receiveShadow = true; group.add(q); });
}
/* ---------- the animals ---------- */
function mergeGeos(parts) {
  let n = 0; const gs = parts.map(([g0, m]) => { const g = g0.index ? g0.toNonIndexed() : g0.clone(); if (m) g.applyMatrix4(m); if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; return g; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g of gs) { pos.set(g.attributes.position.array, o); nor.set(g.attributes.normal.array, o); o += g.attributes.position.count * 3; g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return g;
}
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
// a cylinder from P0 (radius r0) to P1 (radius r1)
const between = (P0, P1, r0, r1 = r0, seg = 6, open = false) => {
  const a = new THREE.Vector3(...P0), b = new THREE.Vector3(...P1), d = b.clone().sub(a), l = d.length() || 0.01;
  return [new THREE.CylinderGeometry(r1, r0, l, seg, 1, open), new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1))];
};
const ball = (x, y, z, sx, sy = sx, sz = sx, seg = 10) => [new THREE.SphereGeometry(1, seg, Math.max(5, seg * 0.7 | 0)), M4(x, y, z, 0, 0, 0, sx, sy, sz)];
// a chain of cylinders through points with radii
const chain = (P, r, seg = 7) => P.slice(1).map((q, i) => between(P[i], q, r[i], r[i + 1], seg));


let BEASTS = null;
function beasts() {
  if (BEASTS) return BEASTS;
  const sauro = mergeGeos([
    ball(0, 6.3, -0.4, 1.95, 1.75, 4.6, 12), ball(0, 6.7, 2.2, 1.85, 1.65, 2.4, 10), ball(0, 6.6, -3.6, 1.55, 1.55, 1.8, 10),
    ...[[1.2, -3], [-1.2, -3], [1.25, 2.6], [-1.25, 2.6]].flatMap(([x, z]) => [between([x, 0, z], [x, 6.2, z], 0.62, 0.72, 7), ball(x, 0.25, z - 0.1, 0.75, 0.3, 0.8, 7)]),
    ...chain([[0, 6.9, 4.2], [0, 6.3, 7.5], [0, 5.2, 11], [0, 4, 14.5], [0, 3.2, 17.5], [0, 2.8, 19.6]], [1.35, 1.0, 0.7, 0.45, 0.22, 0.06]),
  ]);
  const neckPts = [[0, 0, 0], [0, 2.3, -2.4], [0, 4.6, -4.6], [0, 6.6, -6.9], [0, 8.2, -9.3], [0, 9.3, -11.6]];
  const sauroNeck = mergeGeos([...chain(neckPts, [1.25, 1.0, 0.8, 0.62, 0.5, 0.42]), ball(0, 9.2, -12.4, 0.55, 0.6, 1.15, 8), ball(0, 9.0, -13.4, 0.35, 0.3, 0.5, 6)]);
  // a biped, 6.5 m: body level over two hind legs, the tail out behind, a short neck and the head
  const biped = mergeGeos([
    ball(0, 2.05, 0, 0.75, 0.8, 1.6, 10),
    ...[0.42, -0.42].flatMap(x => [between([x, 1.9, 0.3], [x * 1.05, 0.95, 0.05], 0.38, 0.22, 6), between([x * 1.05, 0.95, 0.05], [x * 1.05, 0.05, 0.45], 0.2, 0.12, 5), ball(x * 1.05, 0.08, 0.2, 0.18, 0.08, 0.45, 5)]),
    ...chain([[0, 2.1, 1.3], [0, 2.0, 2.4], [0, 1.85, 3.5], [0, 1.65, 4.6]], [0.5, 0.33, 0.18, 0.05]),
    between([0, 2.2, -1.3], [0, 2.75, -2.2], 0.4, 0.28, 6), ball(0, 2.85, -2.55, 0.3, 0.33, 0.6, 7),
    between([0.3, 1.9, -1.2], [0.35, 1.5, -1.6], 0.1, 0.06, 4), between([-0.3, 1.9, -1.2], [-0.35, 1.5, -1.6], 0.1, 0.06, 4),
  ]);

  for (const g of [sauro, sauroNeck, biped]) g.userData.keep = true;
  const skin = hex => new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).convertSRGBToLinear(), roughness: .85, envMapIntensity: 0 });
  // a pterosaur gliding, as one painted shape
  const m0 = pteranodon(); poseModel(m0, { p: [0, 0, 0], pitch: .05, yaw: 0, bank: 0, fold: 0, crouch: 0, flap: .14 }); m0.root.updateMatrixWorld(true); const Q = [], cs = []; m0.root.traverse(o => { if (o.isMesh) { Q.push([o.geometry, o.matrixWorld.clone()]); const n = o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count, c = o.material.color; for (let i = 0; i < n; i++) cs.push(c.r, c.g, c.b); } });
  const glider = mergeGeos(Q); glider.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); glider.userData.keep = true;
  return BEASTS = { sauro, sauroNeck, biped, glider, skin: skin(0x77705c), skin2: skin(0x7d6548) };
}
function pteranodon() {
  const skin = new THREE.MeshStandardMaterial({ color: 0x7a6452, roughness: 0.85 });
  // the wing membranes glow warm where the low sun comes through them
  const memb = new THREE.MeshStandardMaterial({ color: 0xb08660, roughness: 0.8, side: THREE.DoubleSide, emissive: 0x6a3212, emissiveIntensity: 0.55 });
  const crestM = new THREE.MeshStandardMaterial({ color: 0x9c3a20, roughness: 0.7 }), beakM = new THREE.MeshStandardMaterial({ color: 0xcbb48a, roughness: 0.6 });
  const root = new THREE.Group(); root.rotation.order = 'YXZ'; root.name = 'ptero';
  const body = new THREE.Group(); body.position.y = 0.9; body.scale.setScalar(1.6); root.add(body);   // 1.6 x a Pteranodon
  const add = (geo, mat, pos, rot, g = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); if (rot) m.rotation.set(...rot); m.castShadow = true; g.add(m); return m; };
  add(new THREE.SphereGeometry(1, 10, 8).scale(0.32, 0.34, 0.75), skin, [0, 0, 0.1]);
  add(new THREE.CylinderGeometry(0.1, 0.14, 0.75, 6), skin, [0, 0.28, -0.62], [-0.75, 0, 0]);
  const head = new THREE.Group(); head.position.set(0, 0.55, -0.95); body.add(head);
  add(new THREE.SphereGeometry(0.17, 8, 6), skin, [0, 0, 0], null, head);
  add(new THREE.ConeGeometry(0.12, 1.35, 6), beakM, [0, -0.05, -0.72], [-Math.PI / 2 - 0.08, 0, 0], head);
  add(new THREE.ConeGeometry(0.11, 1.05, 4).scale(0.35, 1, 1.6), crestM, [0, 0.22, 0.48], [Math.PI / 2 + 0.55, 0, 0], head);
  for (const sx of [-0.14, 0.14]) add(new THREE.CylinderGeometry(0.04, 0.06, 0.8, 5), skin, [sx, -0.3, 0.75], [0.9, 0, 0]);
  const tri = (pts, mat, g) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
  const wings = [-1, 1].map(sg => {
    const shoulder = new THREE.Group(); shoulder.position.set(sg * 0.24, 0.12, -0.35); body.add(shoulder);
    tri([[0, 0, 0], [sg * 1.35, 0.05, -0.05], [sg * 1.35, 0, 0.55], [0, 0, 0], [sg * 1.35, 0, 0.55], [sg * 0.05, -0.1, 0.95]], memb, shoulder);
    add(new THREE.CylinderGeometry(0.05, 0.07, 1.35, 5), skin, [sg * 0.68, 0.03, -0.03], [0, 0, Math.PI / 2], shoulder);
    const wrist = new THREE.Group(); wrist.position.set(sg * 1.35, 0.05, -0.05); shoulder.add(wrist);
    tri([[0, 0, 0], [sg * 2.25, 0.1, 0.62], [sg * 0.05, 0, 0.6]], memb, wrist);
    add(new THREE.CylinderGeometry(0.025, 0.05, 2.3, 4), skin, [sg * 1.12, 0.05, 0.3], [0, sg * -0.27, Math.PI / 2], wrist);
    return { sg, shoulder, wrist };
  });
  return { root, body, head, wings };
}
function poseModel(M, s) {
  M.root.position.set(s.p[0], s.p[1], s.p[2]);
  M.root.rotation.set(s.pitch, s.yaw, s.bank);
  M.body.position.y = 1.45 * (0.35 + 0.65 * s.fold) - 0.4 * s.crouch;
  M.head.rotation.x = -0.25 * s.fold;   // head held up on the perch
  for (const W of M.wings) {
    W.shoulder.rotation.set(0, W.sg * 0.55 * s.fold, W.sg * (s.flap - 1.25 * s.fold));
    W.wrist.rotation.set(0, -W.sg * 2.75 * s.fold, 0);
  }
}
const HERD = [[1080, 730, 40], [1165, 800, 200], [1000, 820, -30], [1090, 905, 100], [1210, 790, 150], [960, 760, 20], [1290, 860, -80], [1180, 1010, 60], [1020, 935, 170], [800, 470, 30], [770, 500, 60]];
const SMALL = [[1105, 770, 30], [1120, 762, 60], [1136, 775, -20], [1000, 800, 90], [1008, 792, 140], [560, 330, 40], [548, 338, 10], [980, 520, 200]];
const WHEEL = [[930, 850, 78, 70, .12, 1.2], [1040, 760, 92, 95, -.10, 1.35], [1530, 960, 52, 48, .15, 1.35], [1560, 860, 80, 60, -.13, 1.35], [470, 380, 74, 80, .11, 1.35], [1240, 560, 66, 70, -.12, 1.35], [650, 900, 118, 90, .09, 1.35]];   // round x, y at a height, radius, turn a second, size
function animals(S, h, group, anims, floorY) {
  const B = beasts(), m4 = new THREE.Matrix4(), n4 = new THREE.Matrix4();
  { const b = inst(B.sauro, B.skin, HERD.length, 'herd'), k = inst(B.sauroNeck, B.skin, HERD.length, 'necks'), at = HERD.map(([x, y, a]) => { D0.position.set(x, floorY(x, y), -y); D0.rotation.set(0, a / 57.3, 0); D0.scale.setScalar(1.25); D0.updateMatrix(); return D0.matrix.clone(); });
    at.forEach((m, i) => b.setMatrixAt(i, m)); b.castShadow = k.castShadow = b.receiveShadow = true; group.add(b, k);
    const nod = t => { at.forEach((m, i) => { n4.makeRotationX([-.35, -.12, .16][i % 3] + .10 * Math.sin(t * .13 + i * 1.7)); n4.setPosition(0, 7, -4.4); k.setMatrixAt(i, m4.multiplyMatrices(m, n4)); }); k.instanceMatrix.needsUpdate = true; }; nod(0); anims.push((dt, t) => nod(t)); }
  { const q = inst(B.biped, B.skin2, SMALL.length, 'small'); SMALL.forEach(([x, y, a], i) => { D0.position.set(x, floorY(x, y), -y); D0.rotation.set(0, a / 57.3, 0); D0.scale.setScalar(1); D0.updateMatrix(); q.setMatrixAt(i, D0.matrix); }); q.castShadow = true; group.add(q); }
  { const q = inst(B.glider, M.plain, WHEEL.length, 'gliders'); D0.rotation.order = 'YXZ'; const fly = t => { D0.rotation.order = 'YXZ'; WHEEL.forEach(([x, y, z, r, w, s], i) => { const a = i * 2.1 + t * w, g = Math.sign(w); D0.position.set(x + r * Math.cos(a), z + 4 * Math.sin(t * .1 + i), -y + r * Math.sin(a)); D0.rotation.set(0, -a - (g > 0 ? Math.PI : 0), -g * .32); D0.scale.setScalar(s); D0.updateMatrix(); q.setMatrixAt(i, D0.matrix); }); D0.rotation.order = 'XYZ'; q.instanceMatrix.needsUpdate = true; }; fly(0); group.add(q); anims.push((dt, t) => fly(t)); }
}
/* ---------- the camp, bones in the tar, the other greens' flags: one mesh, painted ---------- */
function built(S, h, group) {
  const P = [], N = [], C = [], I = [], c = new THREE.Color(), v = new THREE.Vector3(), nm = new THREE.Matrix3();
  const add = (g, m, hex) => { const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal, q = g.index; nm.getNormalMatrix(m); c.setHex(hex).convertSRGBToLinear(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); } if (q) for (let i = 0; i < q.count; i++) I.push(b + q.getX(i)); else for (let i = 0; i < p.count; i++) I.push(b + i); g.dispose(); };
  const at = (x, y, z, ry = 0, s = 1) => M4(x, y, z, 0, ry, 0, s);
  if (h.n <= 3) { for (const [x, y, a, s] of [[676, 150, .3, 1.2], [690, 136, .9, 1], [704, 150, -.2, 1], [694, 166, .6, 1.4]]) add(new THREE.CylinderGeometry(.01, 3.6, 3, 4, 1).rotateY(Math.PI / 4).scale(1.25, 1, .9).translate(0, 1.5, 0), at(x, 8.6, -y, a, s), 0xcfc3a2); add(new THREE.BoxGeometry(.14, 9, .14), at(684, 13, -158), 0x5b4431); add(new THREE.BoxGeometry(2.6, 1.5, .05), at(685.4, 16.6, -158), 0xa3432a); for (const [x, y] of [[682, 144], [684, 145.5], [698, 142]]) add(new THREE.BoxGeometry(1.4, 1, 1), at(x, 9.1, -y, x), 0x6d5337); }
  if (h.n <= 3) { const g = mergeGeos([...[-1, 1].flatMap(s => Array.from({ length: 7 }, (_, i) => { const a = i * 1.15 - 3.4; return chain([[a, -.4, .3 * s], [a + .1, 1.5 + .4 * Math.sin(i * .6), 1.25 * s], [a + .25, 2.7 + .5 * Math.sin(i * .6), .65 * s]], [.16, .13, .05], 5); }).flat()), ball(-6, .5, 0, 1.5, .75, .85, 9), ball(-7.4, .25, 0, 1, .45, .5, 7), ...chain([[-5.6, 1, .5], [-5, 2.4, 1.1]], [.18, .04], 5), ...chain([[-5.6, 1, -.5], [-5, 2.4, -1.1]], [.18, .04], 5)]), g2 = g.clone(); add(g, at(259, 6.5, -460, .66, 1.15), 0xb9ab8c); add(g2, M4(213, 6.3, -464, .3, .5, .4, .8), 0xb9ab8c); }
  S.L.greens.forEach((g, i) => { if (i === h.n - 1) return; add(new THREE.CylinderGeometry(.05, .05, 2.4, 5), at(g[0], g[1] + 1.2, g[2]), 0xf6f2e6); add(new THREE.BoxGeometry(1, .6, .05), at(g[0] + .5, g[1] + 2.1, g[2]), 0xffb000); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const m = new THREE.Mesh(g, M.plain); m.castShadow = m.receiveShadow = true; m.name = 'built'; group.add(m);
}
/* ---------- the falls and their spray ---------- */
function falls(group) {
  const P = [], V = [], W = [], I = [], n = 18, lerp = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
  const fall = (pts, z1, z0, out = 2.5) => { const b0 = P.length / 3; let L = 0, w = 0; for (let i = 1; i < pts.length; i++) w += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    for (let i = 0; i < pts.length; i++) { if (i) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l; for (let k = 0; k <= n; k++) { const t = k / n, o = -3 + (out + 3) * Math.min(1, Math.sqrt(t * 7)) + t * 2.2; P.push(pts[i][0] + nx * o, z1 - (z1 - z0) * t * t * .55 - (z1 - z0) * t * .45, -(pts[i][1] + ny * o)); V.push(L, (z1 - z0) * t); W.push(w); } }
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) { const a = b0 + i * (n + 1) + k, b = a + n + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } };
  fall([...lerp([1474, 1192], [1560, 1228], 8), ...lerp([1560, 1228], [1650, 1183], 8).slice(1)], 79.6, -28, 6);
  fall(lerp([1012, 1376], [1012, 1366], 1), 80, 6); fall(lerp([402, 1100], [402, 1091], 1), 80, 6, 4); fall(lerp([112, 912], [117, 926], 2), 80, 6, 4); fall(lerp([71, 460], [74, 476], 2), 80, 6, 4); fall(lerp([1308, 1256], [1313, 1240], 2), 80, 6, 5); fall([[554, 1158], [562, 1163]], 80, 6, 4);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setAttribute('wd', new THREE.Float32BufferAttribute(W, 1)); g.setIndex(I); const q = new THREE.Mesh(g, M.fall); q.renderOrder = 4; q.name = 'falls'; group.add(q);
  const at = [], op = [], r = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(8), mist = (x, y, z, s, o) => { at.push(x, z, -y, s); op.push(o); };
  for (let i = 0; i < 26; i++) mist(1476 + r() * 168, 1165 + r() * 30, -26 + r() * 34, 26 + r() * 34, .5 + .2 * r()); for (let i = 0; i < 9; i++) mist(1480 + r() * 160, 1130 + r() * 50, -10 + r() * 70, 60 + r() * 50, .22); for (let i = 0; i < 14; i++) mist(1465 + r() * 195, 700 + r() * 410, -24 + r() * 14, 40 + r() * 50, .08);
  for (const [x, y] of [[1020, 1370], [410, 1090], [125, 915], [84, 466], [1318, 1242]]) for (let i = 0; i < 4; i++) mist(x + r() * 14 - 4, y + r() * 14 - 7, 8 + r() * 14, 16 + r() * 16, .22); for (let i = 0; i < 18; i++) mist(100 + r() * 1500, -300 - r() * 1300, 20 + r() * 60, 220 + r() * 260, .13);
  const mg = quadGeo(), k = op.length, ig = new THREE.InstancedBufferGeometry(); ig.setIndex(mg.index); ig.setAttribute('position', mg.attributes.position); ig.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); ig.setAttribute('op', new THREE.InstancedBufferAttribute(new Float32Array(op), 1)); ig.instanceCount = k; const s = new THREE.Mesh(ig, M.mist); s.frustumCulled = false; s.renderOrder = 6; s.name = 'mist'; group.add(s);
}

/* ---------- the hole ---------- */
export function buildCanyon(h, T, { group, coarse, renderer, onReady, perch = true }) {   // the name main.js calls on the land-first courses
  R0 = renderer; const id = ++current, a = h.frame.heading * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), X0 = h.frame.x, Z0 = -h.frame.y, base = h.frame.base;
  const fr = { base, to: (X, Z) => { const x = X - X0, z = Z - Z0; return [x * c + z * s, -x * s + z * c]; }, from: (x, z) => [X0 + x * c - z * s, Z0 + x * s + z * c], dirFrom: (x, z) => [x * c - z * s, x * s + z * c] };
  const world = new THREE.Group(); world.name = 'valley'; world.rotation.y = a; { const [ox, oz] = fr.to(0, 0); world.position.set(ox, -base, oz); } group.add(world);
  world.updateMatrixWorld(true); uRot.value.set(c, 0, s, 0, 1, 0, -s, 0, c); FR = fr; SH.at = null;
  const anims = [(dt, clock) => { uTime.value = clock; }], out = { trees: [], ptero: null, anims };
  // the pterosaur on its pillar by the 6th tees, until the round's first shot there sends it off (main.js keeps the 'once')
  if (h.perch && perch) {
    const model = pteranodon(), feet = [h.perch[0], h.perch[2], h.perch[1]]; group.add(model.root); poseModel(model, { p: feet, yaw: 1.0, pitch: .42, bank: 0, fold: 1, flap: 0, crouch: 0 });
    out.ptero = { model, feet, flight: null, t: 0, atTee: true, launch() { if (this.flight) return; this.flight = makeFlight({ perch: feet, floor: (x, z) => T.groundAt(x, z), clear: 16, side: -1 }); this.t = 0; } };
    anims.push(dt => { const p = out.ptero; if (!p.flight) return; p.t += Math.min(dt, .1); const q = p.flight.at(p.t); if (q.gone) { model.root.visible = false; return; } poseModel(model, q); });
  }
  out.ready = preload(h.n).then(([S, F]) => {
    if (id !== current) return;
    if (uMask.value) uMask.value.dispose(); uMask.value = maskTex(F, F.head.mask, 4); uMB.value = box4(F.head.mask);
    for (const k of F.head.mesh) { const q = new THREE.Mesh(unpack(F, k), k.k === 'rock' ? M.rock : M.ground); q.name = k.k; q.castShadow = q.receiveShadow = true; world.add(q); }
    for (const k of S.L.water) { const q = new THREE.Mesh(unpack(S.land, k), M.water); q.name = 'water'; q.renderOrder = 3; world.add(q); }
    buildGround(h, T, F, fr, world); beyond(S, world); plant(F, world, coarse); falls(world); built(S, h, world); animals(S, h, world, anims, (x, y) => { const [u, v] = fr.to(x, -y), D = h.field; return u > D.x0 && v > D.z0 && u < D.x0 + (D.nx - 1) * D.cell && v < D.z0 + (D.nz - 1) * D.cell ? T.groundAt(u, v) + base : 6.3; });
    world.updateMatrixWorld(true); SH.at = null;
    if (dome) { dome.rotation.y = a; group.parent?.add(dome); }
    window.__canyonReady = h.n; onReady?.(); setTimeout(() => { if (id === current) holeBin(h.n % 9 + 1).catch(() => {}); }, 4000);
  }).catch(e => { console.error('valley', e); window.__canyonReady = -1; onReady?.(e); });
  window.__canyonReady = 0; return out;
}
const SH = { at: null };
// the sun's shadow: drawn when the ball has moved on, not every frame (the rock doesn't move; the animals' shadows wait)
export function shade(renderer, sun, focus, sunDir) {
  if (!FR) return; const g = SH.at; if (g && Math.hypot(g.x - focus.x, g.z - focus.z) < 35 && g.sun.distanceToSquared(sunDir) < 1e-6) return;
  SH.at = { x: focus.x, z: focus.z, sun: sunDir.clone() }; sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(sunDir, 700); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
  const [X, Z] = FR.from(focus.x, focus.z); uSC.value.set(X, Z, BOX - 6); renderer.shadowMap.needsUpdate = true;
}
export function sky(time, weather) {   // the photographed sky as it is in the afternoon, tinted for the rest
  uBaked.value = time === 'golden' && weather !== 'overcast' ? 1 : 0; U.grey.value = weather === 'overcast' ? .9 : weather === 'haze' ? .35 : 0; uDay.value = ({ night: .05, morning: .94 }[time] || 1) * (weather === 'overcast' ? .7 : 1);
  U.tint.value.setRGB(...({ morning: [1.04, .95, .86], night: [.035, .05, .10] }[time] || [1, 1, 1])); uHaze.value.copy(HAZE).multiplyScalar(time === 'night' ? .08 : 1); if (dome) dome.visible = true;
}

/* ---------- the map and the lies ---------- */
const NAMES = ['Jungle floor', 'Rock', 'Gravel', 'Tar', 'Slab', 'Bare rock'];
const paint = (h, x, z) => { const D = h.field; if (!D.mDec) D.mDec = Uint8Array.from(atob(D.m), c => c.charCodeAt(0)); return D.mDec[Math.max(0, Math.min(D.nz - 1, Math.round((z - D.z0) / D.cell))) * D.nx + Math.max(0, Math.min(D.nx - 1, Math.round((x - D.x0) / D.cell)))]; };
export const isTar = (h, x, z) => paint(h, x, z) === 3;
export function mapPaint(T, h) {
  const C = { rough: '#5d7d38', firstcut: '#67893d', fairway: '#74a848', fringe: '#7cb24b', green: '#97d163', tee: '#8bbb58', sand: '#d9c3a8', waste: '#8f7d70', water: '#2d2a2c' }, D = ['#46602f', '#7d625c', '#8f7d70', '#17120f', '#8a746c', '#5e5a5b'];
  return (x, z) => { const s = T.surfaceAt(x, z), p = paint(h, x, z); return s === 'water' ? (p === 3 ? D[3] : C.water) : s === 'void' ? (p === 5 || p === 4 ? '#4b4748' : p === 1 ? '#53423f' : '#26331d') : s === 'desert' ? D[p] : C[s] || C.rough; };
}
export const lieName = (h, x, z) => NAMES[paint(h, x, z)] || 'Rock';
