// Draws a cave course (Hollowmere; global THREE). The rock, the ground and all of the light were worked out ahead of
// time from one solid volume (tools/hollowmere/): the meshes come in 48 m blocks at three levels of detail
// (mesh.bin, meshopt-packed) and each hole takes only the blocks its own play can see, finest near its line. Light on
// the rock is in its vertices, light on the ground in maps (light.bin), light in the air in two small volumes (air.bin):
// how bright it is, and where the sun gets in. There are no real lights: nothing here moves but water.
//
// The picture is made in three steps (render()): the scene in linear light, the haze and the sunbeams marched at a third
// of the size, and the two put together with the hole's exposure (hole.light: a few [X, Y, Z, exposure, haze, beams]
// round its views; the eye adjusts as it goes from one to another).
//
// Everything is drawn in course axes (X east, Y north, Z up; cavern.js) under one group turned into the hole's frame.
import { MeshoptDecoder } from '../../vendor/meshoptimizer/meshopt_decoder.mjs';
import { frameMath } from './cavern.js';

const LOW = matchMedia('(pointer: coarse)').matches || !!window.__lowq;
let G = null;           // everything loaded once
const eye = { ex: 1, den: 0.001, bmk: 1, ready: false };

const texUrl = n => new URL(`../../assets/hollowmere/${n}`, import.meta.url).href;
const loadTex = (n, rep, plain) => new Promise((ok, no) => new THREE.TextureLoader().load(texUrl(n), t => {
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (plain) { t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } else t.anisotropy = LOW ? 4 : 8;
  ok(t);
}, undefined, no));

export async function initCave(C) {
  await MeshoptDecoder.ready;
  const M = C.M, [mb, ab, lb, pb, ...tx] = await Promise.all(['mesh.bin', 'air.bin', 'light.bin', 'props.bin'].map(C.bytes).concat(
    [['cliff_d.webp', 1], ['cliff_n.webp', 1], ['ground_d.webp', 1], ['turf_d.webp', 1], ['shrub.webp'], ['tuft.webp'], ['sky.webp'], ['maskC.png', 0, 1], ['maskS.png', 0, 1]].map(a => loadTex(...a))));
  const d3 = (a, n, f) => { const t = new THREE.Data3DTexture(a, ...n); t.format = f; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const d2 = (a, w, h, f, ty = THREE.UnsignedByteType, fi = THREE.LinearFilter) => { const t = new THREE.DataTexture(a, w, h, f, ty); t.minFilter = t.magFilter = fi; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const [X0, Y0, W, H] = M.map, prod = n => n[0] * n[1] * n[2], nf = prod(M.flu.n) * 4, w2 = W >> 1, h2 = H >> 1, ne = w2 * h2 * 3;
  const rgba = off => { const o = new Uint8Array(w2 * h2 * 4); for (let i = 0; i < w2 * h2; i++) { o[i * 4] = lb[off + i * 3]; o[i * 4 + 1] = lb[off + i * 3 + 1]; o[i * 4 + 2] = lb[off + i * 3 + 2]; } return o; };
  const lmG = rgba(0), lmS = rgba(ne), sunM = lb.slice(ne * 2, ne * 2 + W * H * 8), flu = ab.slice(0, nf), beam = ab.slice(nf);
  const heights = new Float32Array(W * H); for (let i = 0; i < heights.length; i++) heights[i] = C.G[i] / 100 - 40;
  const noise = (() => { const n = 256, d = new Uint8Array(n * n * 4); let s = 77; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 2147483647 * 255; } const t = d2(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const v3 = a => new THREE.Vector3(...a), box = g => [v3(g.o), v3(g.n).multiplyScalar(g.s)], [fo, fs] = box(M.vol), [bo, bs] = box(M.beam), [lo, ls] = box(M.flu);
  const V = v => ({ value: v });
  const U = { uF: V(d3(C.vol, M.vol.n, THREE.RedFormat)), uB: V(d3(beam, M.beam.n, THREE.RedFormat)), uL: V(d3(flu, M.flu.n, THREE.RGBAFormat)), uG: V(d2(heights, W, H, THREE.RedFormat, THREE.FloatType, THREE.NearestFilter)), uN: V(noise),
    uEG: V(d2(lmG, w2, h2, THREE.RGBAFormat)), uES: V(d2(lmS, w2, h2, THREE.RGBAFormat)), uSun: V(d2(sunM, W * 2, H * 2, THREE.RGFormat)),
    cd: V(tx[0]), cn: V(tx[1]), gd: V(tx[2]), td: V(tx[3]), shr: V(tx[4]), tuf: V(tx[5]), sky: V(tx[6]), mC: V(tx[7]), mS: V(tx[8]),
    fo: V(fo), fs: V(fs), bo: V(bo), bs: V(bs), lo: V(lo), ls: V(ls), sun: V(v3(M.sun)), cam: V(new THREE.Vector3()), px: V(0.001), uT: V(0), mapo: V(new THREE.Vector4(...M.map)) };
  G = { C, M, U, mb, lmG, lmS, sunM, flu, w2, h2, props: readProps(pb) };
  G.mats = materials(U); G.geos = shapes();
  return G;
}

function readProps(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), n = dv.getUint32(0, true), { head, q } = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), at = 4 + n, out = {};
  for (const k in head) {
    const [off, cnt] = head[k], cr = k === 'crystal', L = new Float32Array(cnt * 8), st = cr ? 16 : 12;
    for (let i = 0; i < cnt; i++) {
      const o = at + off + i * st, p = i * 8; for (let a = 0; a < 3; a++) L[p + a] = q.o[a] + dv.getUint16(o + a * 2, true) * q.s[a];
      if (cr) { L[p + 3] = dv.getUint16(o + 6, true) / 1000; for (let a = 0; a < 3; a++) L[p + 4 + a] = dv.getInt16(o + 8 + a * 2, true) / 1000; L[p + 7] = dv.getUint16(o + 14, true) / 65535; }
      else { L[p + 3] = dv.getUint8(o + 6) / 255 * 6.2832; L[p + 6] = dv.getUint8(o + 7); L[p + 4] = dv.getUint16(o + 8, true) / 500; L[p + 5] = dv.getUint16(o + 10, true) / 500; }
    }
    out[k] = L;
  }
  return out;
}

/* ---------- light on the CPU: for plants, stones and the ball ---------- */
const sq = v => (v / 255) ** 2 * 8;
function airLight(X, Y, Z) { // [r, g, b, sun] in the air at a point
  const { flu, M } = G, [nx, ny, nz] = M.flu.n, s = M.flu.s, f = (v, o, n) => Math.min(n - 1, Math.max(0, Math.round((v - o) / s)));
  const i = ((f(Z, M.flu.o[2], nz) * ny + f(Y, M.flu.o[1], ny)) * nx + f(X, M.flu.o[0], nx)) * 4;
  return [sq(flu[i]), sq(flu[i + 1]), sq(flu[i + 2]), flu[i + 3] / 255];
}
function sunAt(X, Y, up) { const { M, sunM } = G, [X0, Y0, W, H] = M.map, i = Math.min(W * 2 - 1, Math.max(0, Math.round((X - X0) * 2))), j = Math.min(H * 2 - 1, Math.max(0, Math.round((Y - Y0) * 2))); return sunM[(j * W * 2 + i) * 2 + (up ? 1 : 0)] / 255; }

/* ---------- shaders ---------- */
const LIB = `precision highp float;precision highp sampler3D;
uniform sampler3D uF,uB,uL;uniform sampler2D uG,uN,uEG,uES,uSun,cd,cn,gd,td,mC,mS,sky,shr,tuf;uniform vec3 fo,fs,bo,bs,lo,ls,sun,cam;uniform float px,uT;uniform vec4 mapo;
const vec3 SUNC=vec3(5.2,4.6,3.7);
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture(uN,(i+f+.5)/256.).r;}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.29+vn(p*4.3+3.)*.16;}
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float fld(vec3 p){vec3 q=(p-fo)/fs+.5/vec3(textureSize(uF,0));if(q.z>.995)return 12.;return (textureLod(uF,q,0.).r-.5)*24.;}
vec3 flu(vec3 p){vec3 q=(p-lo)/ls+.5/vec3(textureSize(uL,0));if(q.z>.99)return vec3(.72,.95,1.3)*.8;vec3 c=textureLod(uL,q,0.).rgb;return c*c*8.;}
float edge(vec3 p,vec3 n){float r=1.,t=3.;p+=n*1.4;for(int i=0;i<14;i++){float d=fld(p+sun*t);if(d<.0)return 0.;r=min(r,12.*d/t);t+=max(d*.9,2.);if(t>150.||p.z+sun.z*t>192.)break;}return smoothstep(0.,1.,r);}
vec3 skyc(vec3 d){float u=fract(atan(d.x,d.y)/6.28318+.17),v=acos(clamp(d.z,-1.,1.))/3.14159*2048./1100.;vec3 c=textureGrad(sky,vec2(u,1.-min(v,.93)),vec2(.0006,0.),vec2(0.,.0012)).rgb;c=pow(c,vec3(2.2));c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.15);c=mix(c,vec3(.55,.68,.80),smoothstep(.12,-.02,d.z)*.8);return c*2.0;}
float lakeR(vec3 p){return smoothstep(590.,540.,p.y)*smoothstep(170.,240.,p.y)*smoothstep(1225.,1250.,p.x)*smoothstep(1500.,1480.,p.x)*smoothstep(30.,44.,p.z);}
vec3 worms(vec3 p,float dist){float m=lakeR(p);if(m<=0.)return vec3(0.);vec3 s=vec3(0.);for(int k=0;k<2;k++){float cs=k==0?1.5:3.1;vec3 q=p/cs;vec3 c=floor(q);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec3 o=c+vec3(i,j,0);vec3 h=h3(o+float(k)*31.);float den=smoothstep(.36,.66,fb(o.xy*cs*.05+3.));if(h.z>den*.9)continue;float d=length((q.xy-o.xy-h.xy))*cs;float r=max(.10+.10*h.x,px*dist*1.0);s+=vec3(.16,.95,1.)*(.35+.9*h.y)*(.85+.15*sin(uT*.7+h.x*40.))*smoothstep(r,r*.3,d)*min(1.,.022/(r*r))*9.;}}return s*m;}
vec3 toneRock(vec3 t){float g=dot(t,vec3(.35,.5,.15));return pow(vec3(g),vec3(1.1))*vec3(1.42,1.31,1.13);}
`;
const V0 = 'out vec3 vP;out vec3 vN;out vec4 vE;in vec4 aE;void main(){vP=position;vN=normal;vE=vec4(aE.rgb*aE.rgb*8.,aE.w);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
// instances: aP = where and which way, aQ = width, height, kind; aL = the light where it stands (rgb, sun)
const VI = 'in vec4 aP;in vec4 aQ;in vec4 aL;out vec3 vP;out vec3 vN;out vec4 vE;out vec4 vL;out vec2 vU;void main(){float c=cos(aP.w),s=sin(aP.w);vec3 q=position*vec3(aQ.x,aQ.x,aQ.y);vec3 w=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z)+aP.xyz;vP=w;vN=vec3(normal.x*c-normal.y*s,normal.x*s+normal.y*c,normal.z);vE=vec4(aQ.zw,position.z,aP.w);vL=aL;vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);}';
const VC = `in vec4 aP;in vec4 aQ;out vec3 vP;out vec3 vN;out vec4 vE;void main(){vec3 a=normalize(aQ.xyz);vec3 u=normalize(cross(a,abs(a.z)<.9?vec3(0.,0.,1.):vec3(1.,0.,0.)));vec3 w=cross(a,u);float L=length(aQ.xyz);float r=aP.w;vec3 q=u*position.x*r+w*position.y*r+a*position.z*L;vP=q+aP.xyz;vN=normalize(u*normal.x+w*normal.y+a*normal.z*r/L*1.);vE=vec4(position.z,aQ.w,0.,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;

function materials(U) {
  const mat = (frag, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, vertexShader: o.v || V0, fragmentShader: LIB + 'in vec3 vP;in vec3 vN;in vec4 vE;out vec4 oC;\n' + frag, side: THREE.DoubleSide, toneMapped: false, ...o.x });
  const rock = mat(`void main(){vec3 n=normalize(vN);vec3 p=vP;float dist=length(cam-p);vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;
 vec2 a=vec2(p.y,p.z+1.5*fb(p.xy*.05)),b=vec2(p.x,p.z+1.5*fb(p.xy*.05)),c=p.xy;float S=1./15.;
 #define TX(q) mix(texture(cd,(q)*S).rgb,texture(cd,(q)*S*.43+.37).rgb,.45)
 vec3 t=TX(a)*w.x+TX(b)*w.y+TX(c)*w.z;float near=smoothstep(60.,8.,dist);if(near>0.)t*=mix(vec3(1.),.55+1.1*(texture(cd,a*S*4.1).ggg*w.x+texture(cd,b*S*4.1).ggg*w.y+texture(cd,c*S*4.1).ggg*w.z),near*.7);
 t=pow(t,vec3(1.8));t=toneRock(t);
 vec3 na=texture(cn,a*S).xyz*2.-1.,nb=texture(cn,b*S).xyz*2.-1.,nc=texture(cn,c*S).xyz*2.-1.;vec3 bn=normalize(n*1.25+1.15*(vec3(0.,na.x,na.y)*w.x+vec3(nb.x,0.,nb.y)*w.y+vec3(nc.x,nc.y,0.)*w.z));
 float bed=vn(vec2(p.z*.23+2.*fb(p.xy*.03),3.));t*=.74+.5*bed;t=mix(t,t*vec3(1.08,.86,.62),smoothstep(.5,.8,fb(vec2(p.z*.09,2.)+p.xy*.012))*.6);
 float al=p.x*.7+p.y*.7;float st=smoothstep(.55,.78,fb(vec2((p.x-p.y)*.35+al*.2,p.z*.035)))*(1.-w.z);t*=mix(vec3(1.),vec3(.42,.40,.40),st*.65);
 float fl=smoothstep(.60,.76,fb(vec2(al*.12+9.,p.z*.012+4.)))*(1.-w.z*.7);t=mix(t,vec3(.62,.54,.42)*(.7+.5*fb(vec2(al*1.2,p.z*.06))),fl*.55);
 vec3 E=max(vE.rgb,0.);float day=smoothstep(.10,.42,E.b)*step(.0,p.z);float ms=smoothstep(.36,.62,fb(p.xy*.09+p.z*.07)+.30*n.z+.10*day);t=mix(t,vec3(.052,.098,.020)*(.55+.9*fb(p.xy*1.1+p.z)),ms*day*.86*smoothstep(-.35,.3,n.z));
 float cav=clamp(.55+.9*dot(t,vec3(.4)),.5,1.);float nl=max(0.,dot(bn,sun))*smoothstep(-.1,.25,dot(n,sun));
 float sv=vE.w;if(nl>0.&&sv>.02&&sv<.98)sv=edge(p,n);
 vec3 L=E*(.72+.42*dot(bn,n))*(1.+.35*(bn.z-n.z))*cav+SUNC*nl*sv;
 vec3 v=normalize(cam-p);float wet=smoothstep(.45,.75,fb(p.xy*.07+p.z*.05+5.));float fr=pow(1.-max(0.,dot(bn,v)),4.);vec3 col=t*L+wet*fr*E*.10+wet*pow(max(0.,dot(reflect(-v,bn),vec3(0.,0.,1.))),14.)*E*.12;
 if(n.z<-.15)col+=worms(p,dist)*smoothstep(-.15,-.5,n.z);oC=vec4(col,1.);}`);
  const grd = S => mat(`void main(){vec3 n=normalize(vN);if(n.z<0.)n=-n;vec3 p=vP;float dist=length(cam-p);vec2 q=p.xy;vec2 mu=(q-mapo.xy+.5)/mapo.zw;vec3 m=texture(${S ? 'mS' : 'mC'},mu).rgb;m=(.5-m)*16.;float fF=m.r,fG=m.g,fB=m.b;
 vec3 E=texture(${S ? 'uES' : 'uEG'},(q-mapo.xy)/mapo.zw).rgb;E=E*E*8.;float sv=smoothstep(.12,.88,texture(uSun,(q-mapo.xy+.25)/mapo.zw).${S ? 'g' : 'r'});
 float n1=fb(q*.16),n2=fb(q*1.3),aa=max(fwidth(q.x)+fwidth(q.y),.05)*.6,near1=smoothstep(60.,8.,dist),vn1=smoothstep(14.,2.,dist);
 float sl=1.-n.z;vec3 g=pow(mix(texture(gd,q/7.3).rgb,texture(gd,q/31.+.3).rgb,.4),vec3(1.9));vec3 nat=toneRock(g)*(.55+.7*fb(q*.09+3.))*${S ? 'vec3(.5,.5,.4)' : 'vec3(.62,.58,.52)'};
 vec3 cl=toneRock(pow(texture(cd,q/13.).rgb,vec3(1.8)));nat=mix(nat,cl*.8,smoothstep(.36,.62,fb(q*.05+9.))*.8);
 if(sl>.16){vec3 side=toneRock(pow(texture(cd,vec2(abs(n.x)>abs(n.y)?p.y:p.x,p.z)/15.).rgb,vec3(1.8)));nat=mix(nat,side,smoothstep(.16,.36,sl));}
 float day=smoothstep(.08,.40,E.b);float ms=smoothstep(.40,.62,fb(q*.11+2.)+.14*n2);nat=mix(nat,vec3(.050,.092,.020)*(.5+1.*texture(td,q/2.3).g),${S ? '.93' : 'max(ms*(.25+.75*day)*.9,.9*smoothstep(.3,.8,max(E.b,sv)))'}*smoothstep(.45,.15,sl));
 ${S ? '' : `float tv=smoothstep(985.,1000.,p.x)*smoothstep(800.,815.,p.y-.35*(p.x-985.)+0.)*smoothstep(1260.,1240.,p.x)*smoothstep(1100.,1060.,p.y);if(tv>0.){float tr=tv*smoothstep(3.,6.,min(fF,fG));nat=mix(nat,vec3(.70,.62,.47)*(.62+.5*fb(q*.6+p.z*.4))*(.75+.4*n1),tr*.88);}`}
 float tA=texture(td,q/1.7).g,tB=texture(td,q/.43+.3).g,tC=texture(td,q/9.1).g,tD=texture(td,q/.21+.6).g;float blade=mix(1.,.30+tB*1.4,near1)*mix(1.,.40+tD*1.2,vn1)*mix(1.,.62+tA*.76,smoothstep(160.,20.,dist))*(.86+.28*tC);
 vec3 rough=vec3(.048,.088,.018)*(.45+1.1*tA)*(.8+.45*n1)*mix(1.,.55+tB*.9,near1);
 float mow=smoothstep(-.12,.12,sin((q.x*.86+q.y*.5)*3.14159/6.2)),mow2=smoothstep(-.1,.1,sin((q.x*-.7+q.y*.72)*3.14159/6.2));
 vec3 fair=mix(vec3(.056,.120,.022),vec3(.082,.162,.030),mow)*mix(.96,1.04,mow2)*blade*(.90+.2*n1);vec3 grn=mix(vec3(.094,.190,.040),vec3(.108,.210,.046),smoothstep(-.1,.1,sin(q.x*3.14159/1.5)))*(.93+.14*tA)*mix(1.,.62+tB*.76,near1);
 vec3 coll=vec3(.084,.156,.026)*blade;float tE=min(fF-5.4,fG-6.4)+2.4*(fb(q*.42)-.5)*2.+.8*(n2-.5);vec3 c=nat;float w=smoothstep(.55,-.55,tE);c=mix(c,rough,w);
 float cut=smoothstep(aa,-aa,fF);c=mix(c,fair,cut);c*=1.-.30*smoothstep(.55,0.,abs(fF-.28))*(1.-cut)*w;c=mix(c,coll,smoothstep(aa,-aa,fG-2.6));float gr=smoothstep(aa,-aa,fG);c=mix(c,grn,gr);
 float bk=smoothstep(aa,-aa,fB);vec3 sand=vec3(.56,.48,.34)*(.86+.28*fb(q*2.2))*(.94+.08*sin((q.x*.6+q.y)*16.)*near1);c=mix(c,vec3(.022,.04,.008),smoothstep(.62,.12,fB)*(1.-bk)*.8*w);c=mix(c,sand,bk);
 float nl=max(0.,dot(n,sun));E=max(E,vec3(.050,.056,.058))*mix(1.,1.25,w);float bmp=1.+.35*(1.-w)*(texture(gd,q/3.1).g-.45);vec3 L=E*bmp+SUNC*nl*sv*bmp;vec3 col=c*L;
 vec3 v=normalize(cam-p);col+=(1.-w)*(1.-bk)*pow(1.-max(0.,dot(n,v)),5.)*E*.12*smoothstep(.4,.7,n1);oC=vec4(col,1.);}`);
  const hill = mat(`void main(){vec3 n=normalize(vN);if(n.z<0.)n=-n;vec3 p=vP;vec2 q=p.xy;vec3 E=texture(uES,(q-mapo.xy)/mapo.zw).rgb;E=E*E*8.;float sv=smoothstep(.12,.88,texture(uSun,(q-mapo.xy+.25)/mapo.zw).g);vec3 c=vec3(.040,.078,.018)*(.4+1.2*texture(td,q/6.).g)*(.6+.8*fb(q*.12));c=mix(c,toneRock(pow(texture(cd,vec2(p.x+p.y,p.z)/16.).rgb,vec3(1.8)))*.8,smoothstep(.3,.5,1.-n.z)*.7);oC=vec4(c*(E+SUNC*max(0.,dot(n,sun))*sv),1.);}`);
  const water = mat(`float gz(vec2 q){vec2 f=q-mapo.xy;ivec2 i=ivec2(clamp(floor(f),vec2(0.),mapo.zw-2.));f-=vec2(i);return mix(mix(texelFetch(uG,i,0).r,texelFetch(uG,i+ivec2(1,0),0).r,f.x),mix(texelFetch(uG,i+ivec2(0,1),0).r,texelFetch(uG,i+ivec2(1,1),0).r,f.x),f.y);}
void main(){vec3 p=vP;vec2 q=p.xy;float dep=max(0.,p.z-gz(q));vec3 v=normalize(p-cam);float dist=length(p-cam);float k=.028*smoothstep(260.,20.,dist)+.004;vec2 w1=q*.55+vec2(uT*.10,uT*.06),w2=q*.83-vec2(uT*.07,uT*.09);float h0=fb(w1)+.5*fb(w2);vec3 n=normalize(vec3((h0-fb(w1+vec2(.3,0.))-.5*fb(w2+vec2(.3,0.)))*k*7.,(h0-fb(w1+vec2(0.,.3))-.5*fb(w2+vec2(0.,.3)))*k*7.,1.));
 vec3 F=flu(p+vec3(0.,0.,6.));float sv=smoothstep(.12,.88,texture(uSun,(q-mapo.xy+.25)/mapo.zw).r);
 vec3 r=reflect(v,n);r.z=abs(r.z)+.004;float t=2.;vec3 h=p;bool hit=false,out1=false;for(int i=0;i<${LOW ? 30 : 48};i++){h=p+r*t;float d=fld(h+vec3(0.,0.,.6));if(d<.12&&t>4.){hit=true;break;}t+=max(d*.8,1.2);if(h.z>180.){out1=true;break;}if(t>520.)break;}
 vec3 rc;if(!out1){vec3 e=flu(h-r*3.5);float tx=.75+.5*fb(vec2(h.x+h.y,h.z)*.13);vec3 al=abs(h.z-gz(h.xy))<3.?vec3(.10,.17,.05):toneRock(pow(textureLod(cd,vec2(h.x+h.y,h.z)/15.,2.).rgb,vec3(1.8)));vec3 bk=(h-r*3.-bo)/bs+.5/vec3(textureSize(uB,0));float hs=bk.z>.98?1.:textureLod(uB,bk,0.).r;rc=al*tx*(e+SUNC*.4*hs);rc+=worms(h,dist+t)*.8;}else rc=skyc(r);
 float fr=.02+.98*pow(1.-max(0.,dot(-v,n)),5.);vec3 ab=exp(-dep*vec3(.42,.075,.10)*1.6);vec3 bed=vec3(.50,.50,.40)*ab;vec3 sc=vec3(.012,.20,.21)*(1.-exp(-dep*.35));vec3 L=F+SUNC*.55*sv;vec3 col=(bed*.55+sc)*L*.72;oC=vec4(mix(col,rc,clamp(fr,0.,1.)),1.);}`);
  const leaf = (t, cx, cy, col, soft) => mat(`in vec2 vU;in vec4 vL;void main(){float k=vE.x;vec2 uv=vec2((mod(k,${cx}.)+vU.x)/${cx}.,(floor(k/${cx}.)+vU.y)/${cy}.);vec4 c=texture(${t},uv);if(c.a<.38)discard;vec3 al=pow(c.rgb/max(c.a,.3)*.95,vec3(1.9));al*=${col}*(.65+.7*fract(vE.w*7.31));float ao=.35+.65*vE.z;oC=vec4(al*(${soft ? 'flu(vP+vec3(0.,0.,1.5))' : 'vL.rgb'}*1.05*ao+SUNC*vL.a*(.30+.45*vE.z)),1.);}`, { v: VI });
  U.vin = { value: vineTex() };
  const fall = mat(`in vec2 vU;in vec4 vL;void main(){float x=vU.x-.5;float z=vP.z+uT*(9.+3.*vn(vec2(vU.x*4.,1.)));float s=fb(vec2(vU.x*vE.x*2.2,z*.045+3.))*.6+.4*fb(vec2(vU.x*vE.x*7.,z*.11));float a=smoothstep(.5,.16,abs(x)+.24*(fb(vec2(z*.12,vE.w*9.+step(0.,x)*4.))-.4))*smoothstep(.22,.62,s+.12*(1.-vU.y));if(a<.02)discard;vec3 E=flu(vP);vec3 k=(vP-bo)/bs+.5/vec3(textureSize(uB,0));float sv=k.z>.98?1.:textureLod(uB,k,0.).r;oC=vec4(vec3(.62,.68,.71)*(E*.8+SUNC*.16*sv)*(.55+.75*s),a*(.5+.3*s));}`, { v: VI, x: { transparent: true, depthWrite: false } });
  const crystal = mat(`void main(){vec3 n=normalize(vN);vec3 v=normalize(cam-vP);if(dot(n,v)<0.)n=-n;float tip=vE.x,rnd=vE.y;vec3 E=flu(vP+n*1.);vec3 r=reflect(-v,n);vec3 rr=refract(-v,n,.66);float f=.05+.95*pow(1.-max(0.,dot(n,v)),4.);
 vec3 deep=mix(vec3(.17,.035,.42),vec3(.34,.10,.62),rnd),pale=vec3(.80,.66,1.);vec3 body=mix(deep,pale,smoothstep(.15,1.,tip)*.75+.10*rnd);float fac=.45+.9*pow(abs(dot(n,normalize(vec3(.3,.5,.75)))),1.5)+.5*pow(abs(dot(rr,normalize(vec3(-.6,.2,.6)))),6.);
 float gl=pow(max(0.,dot(r,normalize(vec3(-.2,-.4,.9)))),22.)+.6*pow(max(0.,dot(r,normalize(vec3(.6,-.6,.4)))),30.);vec3 Ln=E+vec3(.05,.03,.09);oC=vec4(body*Ln*fac*1.35+Ln*(f*.35+gl*2.2)*vec3(.9,.82,1.1)+body*body*Ln*.7*tip,1.);}`, { v: VC });
  const stone = mat(`in vec2 vU;in vec4 vL;void main(){vec3 n=normalize(vN);vec3 p=vP;vec3 w=abs(n);w/=w.x+w.y+w.z;vec3 t=texture(cd,p.yz/6.).rgb*w.x+texture(cd,p.xz/6.).rgb*w.y+texture(cd,p.xy/6.).rgb*w.z;t=toneRock(pow(t,vec3(1.8)))*.85;vec3 E=flu(p+n*2.);float day=smoothstep(.12,.45,E.b);t=mix(t,vec3(.05,.09,.02),day*smoothstep(.35,.8,n.z+.4*(fb(p.xy)-.5))*.8);oC=vec4(t*(E*(.55+.45*n.z)+SUNC*max(0.,dot(n,sun))*vL.a),1.);}`, { v: VI });
  const post = mat('in vec2 vU;void main(){oC=vec4(vec3(.05,.035,.022)*(flu(vP)+.2),1.);}', { v: VI }), lamp = mat('in vec2 vU;void main(){oC=vec4(vec3(1.,.50,.16)*1.7,1.);}', { v: VI });
  const dome = mat('void main(){oC=vec4(skyc(normalize(vP)),1.);}', { v: 'out vec3 vP;out vec3 vN;out vec4 vE;void main(){vP=position;vN=normal;vE=vec4(0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', x: { depthWrite: false } });
  return { rock, ground: grd(false), surf: grd(true), hills: hill, water, tree: leaf('shr', 4, 2, 'vec3(.24,.42,.13)*(.55+.9*fract(vE.w*3.7))'), fern: leaf('tuf', 4, 1, 'vec3(.24,.44,.11)'), vine: (() => { const m = leaf('vin', 1, 1, 'vec3(.34,.40,.22)*.55', true); m.fragmentShader = m.fragmentShader.replace('tuf;', 'tuf,vin;').replace('c.a<.38', 'c.a<.2'); return m; })(), fall, crystal, stone, post, lamp, dome };
}
function vineTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const x = c.getContext('2d'); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 15; i++) {
    let px = 20 + r() * 216; const len = (0.18 + 0.82 * r() ** 1.1) * 1010, g = 60 + r() * 80;
    x.strokeStyle = `rgb(${g * 0.62 | 0},${g | 0},${g * 0.34 | 0})`; x.lineWidth = 2.6 + r() * 2.4; x.beginPath(); x.moveTo(px, 0); for (let y = 0; y < len; y += 16) { px += (r() - 0.5) * 3; x.lineTo(px, y); } x.stroke();
    for (let y = 8; y < len; y += 5 + r() * 7) { const q = g * (0.7 + r() * 0.9); x.fillStyle = `rgb(${q * 0.6 | 0},${q | 0},${q * 0.32 | 0})`; x.beginPath(); x.ellipse(px + (r() - 0.5) * 11, y, 2 + r() * 3.6, 1.6 + r() * 2.6, r() * 3, 0, 7); x.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

/* ---------- shapes that are drawn many times ---------- */
function shapes() {
  const F = (a, n) => new THREE.Float32BufferAttribute(a, n);
  const cards = k => { const P = [], Uv = [], N = [], I = []; for (let i = 0; i < k; i++) { const a = i / k * Math.PI, c = Math.cos(a) / 2, s = Math.sin(a) / 2, b = P.length / 3; P.push(-c, -s, 0, c, s, 0, -c, -s, 1, c, s, 1); Uv.push(0, 0, 1, 0, 0, 1, 1, 1); for (let j = 0; j < 4; j++) N.push(-s * 2, c * 2, 0.6); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', F(P, 3)); g.setAttribute('uv', F(Uv, 2)); g.setAttribute('normal', F(N, 3)); g.setIndex(I); return g; };
  const rock = d => { const g = new THREE.IcosahedronGeometry(1, d), p = g.attributes.position, nz = (x, y, z) => Math.sin(x * 3.1 + y * 1.7) * 0.5 + Math.sin(y * 4.3 + z * 2.9) * 0.3 + Math.sin(z * 5.7 + x * 4.1) * 0.2, q = v => Math.sign(v) * Math.abs(v) ** 0.72, N = [];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.22 * nz(x, y, z); p.setXYZ(i, q(x) * k, q(y) * k * 0.8, q(z) * k * 0.62 + 0.25); const nx = Math.sign(x) * Math.abs(x) ** 1.3, ny = Math.sign(y) * Math.abs(y) ** 1.3 * 1.25, nn = Math.sign(z) * Math.abs(z) ** 1.3 * 1.6, l = Math.hypot(nx, ny, nn) || 1; N.push(nx / l, ny / l, nn / l); }
    g.setAttribute('normal', F(N, 3)); return g; };
  const crystal = (() => { const P0 = [], N0 = [], ring = (z, r) => Array.from({ length: 6 }, (_, i) => [Math.cos(i / 6 * 6.2832) * r, Math.sin(i / 6 * 6.2832) * r, z]), a = ring(0, 0.8), b = ring(0.74, 1), t = [0.1, 0.06, 1];
    const tri = (p, q, r) => { const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; for (const w of [p, q, r]) { P0.push(...w); N0.push(...n.map(x => x / l)); } };
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; tri(a[i], a[j], b[i]); tri(b[i], a[j], b[j]); tri(b[i], b[j], t); } const g = new THREE.BufferGeometry(); g.setAttribute('position', F(P0, 3)); g.setAttribute('normal', F(N0, 3)); return g; })();
  return { tree: cards(3), treeFar: cards(2), fern: cards(2), vine: cards(2), fall: cards(2), stone: rock(2), stoneFar: rock(1), crystal,
    post: new THREE.CylinderGeometry(0.09, 0.12, 4, 6).rotateX(Math.PI / 2).translate(0, 0, 2), lamp: new THREE.CylinderGeometry(0.34, 0.26, 0.9, 6).rotateX(Math.PI / 2).translate(0, 0, 4.2) };
}

/* ---------- a hole ---------- */
const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
let NOW = null;   // the hole being drawn: { root, W, inv, light }

export function buildCavern(h, k, { group }) {
  const { C, M, mats, geos, props } = G, [X0, Y0] = M.map, cs = M.cs, [cx, cy] = M.cn, F = h.frame, fm = frameMath(F);
  const W = new THREE.Group(); W.matrixAutoUpdate = false; W.name = 'cave';
  const [rx, ry] = [F.dir[1], -F.dir[0]], [fx, fy] = F.dir, [ax, ay] = F.at;
  W.matrix.set(rx, ry, 0, -(ax * rx + ay * ry), 0, 0, 1, -F.base, -fx, -fy, 0, ax * fx + ay * fy, 0, 0, 0, 1); group.add(W);
  // ---- the blocks this hole can see, gathered into sheets of up to 4 x 4 blocks so they cull well in few draws
  const see = M.seen[k], dist = M.dist[k], q = M.q; let tris = 0;
  for (const nm of ['rock', 'ground', 'surf', 'hills', 'water']) {
    const D = M.lodd[nm], sheets = new Map();
    for (const c in M.mesh[nm]) {
      if (!see[c]) continue; const d = dist[c], l = M.mesh[nm][c][d <= D[0] ? 0 : d <= D[1] ? 1 : 2]; if (!l) continue;
      const i = c % cx, j = c / cx | 0, key = (j >> 2) * 64 + (i >> 2); if (!sheets.has(key)) sheets.set(key, []); sheets.get(key).push(l);
    }
    for (const L of sheets.values()) {
      const nv = L.reduce((a, l) => a + l[0], 0), ni = L.reduce((a, l) => a + l[1], 0), P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), E = nm === 'rock' ? new Uint8Array(nv * 4) : null, I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v0 = 0, i0 = 0;
      for (const [n, m, vo, vl, io, il] of L) {
        const vb = new Uint8Array(n * 12), ib = new Uint8Array(m * 4); MeshoptDecoder.decodeVertexBuffer(vb, n, 12, G.mb.subarray(vo, vo + vl)); MeshoptDecoder.decodeIndexBuffer(ib, m, 4, G.mb.subarray(io, io + il));
        const u16 = new Uint16Array(vb.buffer), i8 = new Int8Array(vb.buffer), i32 = new Uint32Array(ib.buffer);
        for (let i = 0; i < n; i++) {
          const o = v0 + i; for (let a = 0; a < 3; a++) P[o * 3 + a] = q.o[a] + u16[i * 6 + a] * q.s[a];
          let x = i8[i * 12 + 6] / 127, y = i8[i * 12 + 7] / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const t = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = t; } const s = 127 / (Math.hypot(x, y, z) || 1); N[o * 4] = x * s; N[o * 4 + 1] = y * s; N[o * 4 + 2] = z * s;
          if (E) for (let a = 0; a < 4; a++) E[o * 4 + a] = vb[i * 12 + 8 + a];
        }
        for (let i = 0; i < m; i++) I[i0 + i] = i32[i] + v0; v0 += n; i0 += m;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); if (E) g.setAttribute('aE', new THREE.BufferAttribute(E, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
      const o = new THREE.Mesh(g, mats[nm]); o.name = nm; W.add(o); tris += ni / 3;
    }
  }
  // ---- plants, stones, crystals, lanterns: what stands in the blocks it can see, thinning with distance
  const path = [h.line, ...Object.values(h.tees).map(t => [t, h.line[1]])].map(L => L.map(p => fm.toCourse(p[0], p[1]))), near = (x, y) => { let d = 1e9; for (const L of path) for (let i = 1; i < L.length; i++) d = Math.min(d, segD(x, y, L[i - 1], L[i])); return d; };
  const cell = (x, y) => see[Math.min(cy - 1, Math.max(0, (y - Y0) / cs | 0)) * cx + Math.min(cx - 1, Math.max(0, (x - X0) / cs | 0))];
  const add = (geo, L, m, name, box) => {
    if (!L.length) return; const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]);
    const A = new Float32Array(L.length * 4), B = new Float32Array(L.length * 4), l = new Float32Array(L.length * 4), bb = new THREE.Box3(), v = new THREE.Vector3(); let big = 0;
    L.forEach((p, i) => { A.set(p.slice(0, 4), i * 4); B.set(p.slice(4, 8), i * 4); if (p[8]) l.set(p[8], i * 4); bb.expandByPoint(v.set(p[0], p[1], p[2])); big = Math.max(big, Math.abs(p[4]), Math.abs(p[5])); });
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('aL', new THREE.InstancedBufferAttribute(l, 4)); g.instanceCount = L.length; g.userData.shared = true;
    g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += big + 2;
    const o = new THREE.Mesh(g, m); o.name = name; o.userData.solidBox = box; W.add(o); tris += L.length * (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
  };
  const high = h.top && !h.levels, pick = (key, f) => { const P = props[key], o = []; for (let i = 0; i < P.length; i += 8) { if (!cell(P[i], P[i + 1])) continue; const p = Array.from(P.subarray(i, i + 8)); if (f(p, i / 8)) o.push(p); } return o; };
  const isUp = p => p[2] > C.hAt(C.S, p[0], p[1]) - 3, lit = p => { const up = isUp(p), e = airLight(p[0], p[1], p[2] + 3); p[8] = [e[0], e[1], e[2], sunAt(p[0], p[1], up)]; return true; };
  const far = LOW ? 260 : 420, trees = pick('tree', (p, i) => { const up = isUp(p); if (up && !h.top && p[2] < 1e9 && near(p[0], p[1]) > 200) return false; const d = near(p[0], p[1]); p.d = d; if (d > 140) { const keep = d > far ? 0.22 : 0.5; if ((i * 0.618034) % 1 > keep) return false; p[4] *= 1.25; p[5] *= 1.1; } return lit(p); });
  add(geos.tree, trees.filter(p => p.d <= 90), mats.tree, 'tree'); add(geos.treeFar, trees.filter(p => p.d > 90), mats.tree, 'tree');
  add(geos.fern, pick('fern', (p, i) => { const d = near(p[0], p[1]); return (d < 60 || (d < 130 && (i * 0.618034) % 1 < 0.45)) && lit(p); }), mats.fern, 'fern');
  add(geos.vine, pick('vine', p => { p[8] = [0, 0, 0, 0.10]; return true; }), mats.vine, 'vine');
  const stones = pick('rock', p => { p.d = near(p[0], p[1]); return !(high) && (p.d < 160 || p[4] > 1.4) && lit(p); });
  add(geos.stone, stones.filter(p => p.d < 45), mats.stone, 'stone'); add(geos.stoneFar, stones.filter(p => p.d >= 45), mats.stone, 'stone');
  add(geos.fall, pick('fall', () => true), mats.fall, 'fall');
  add(geos.crystal, pick('crystal', () => true), mats.crystal, 'crystal');
  if (!high) { const L = M.lamps.filter(l => cell(l[0], l[1])).map(l => [l[0], l[1], l[2] - 0.2, 0, 1, 1, 0, 0]); add(geos.post, L, mats.post, 'post'); add(geos.lamp, L, mats.lamp, 'lamp'); }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6000, 32, 16), mats.dome); dome.renderOrder = -9; dome.frustumCulled = false; dome.name = 'dome'; W.add(dome);
  NOW = { h, W, dome, inv: new THREE.Matrix4().copy(W.matrix).invert(), fm, light: h.light, tris: Math.round(tris) }; eye.ready = false;
  return { anims: [(dt, clock) => { G.U.uT.value = clock % 3600; }], trees: [], tris: NOW.tris };
}
// the sun, in the hole's frame
export function sunDirOf(h, out) { const s = G.M.sun, f = frameMath(h.frame), [x, z] = f.vecToHole(s[0], s[1]); return out.set(x, s[2], z).normalize(); }
// how bright the air is where the ball lies, for the few things the game lights itself (the ball, the pin): 0-1
export function lightAt(x, y, z) { const [X, Y] = NOW.fm.toCourse(x, z), l = airLight(X, Y, y + NOW.h.frame.base + 1); return (l[0] + l[1] + l[2]) / 3; }
export const exposure = () => eye.ex;

/* ---------- the picture ---------- */
let RT = null, ST = null, scat = null, comp = null, quad = null, PS = null, PC = null;
function passes() {
  const U = G.U, sh = f => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...U, tC: { value: null }, tD: { value: null }, tS: { value: null }, ivp: { value: new THREE.Matrix4() }, uZ: { value: new THREE.Vector2() }, ex: { value: 1 }, den: { value: 0.001 }, bmk: { value: 1 }, sz: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: LIB + 'in vec2 u;out vec4 oC;uniform sampler2D tC,tD,tS;uniform mat4 ivp;uniform vec2 uZ,sz;uniform float ex,den,bmk;float lin(float z){return uZ.x*uZ.y/(uZ.y-z*(uZ.y-uZ.x));}\n' + f });
  scat = sh(`void main(){float z=texture(tD,u).r;vec4 h=ivp*vec4(u*2.-1.,z*2.-1.,1.);vec3 p=h.xyz/h.w;vec3 d=p-cam;float L=min(length(d),900.);d=normalize(d);ivec2 g=ivec2(gl_FragCoord.xy)&3;int o=g.x+g.y*4;const int B[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);float j=(float(B[o])+.5)/16.;const int N=${LOW ? 18 : 28};vec3 s=vec3(0.);float T=1.;float g2=.55+.9*pow(max(0.,dot(d,sun)),3.);
 for(int i=0;i<N;i++){float a=(float(i))/float(N),b=(float(i)+1.)/float(N),m=(float(i)+j)/float(N);float dt=(b*b-a*a)*L,t=m*m*L;vec3 q=cam+d*t;vec3 k=(q-bo)/bs+.5/vec3(textureSize(uB,0));float in1=step(k.z,.98);float sv=in1*textureLod(uB,k,0.).r;float mist=(.6+.8*vn(q.xy*.022+q.z*.03+uT*.02))*(1.+1.2*smoothstep(30.,0.,q.z));float sg=den*mist*mix(.35,1.,in1)*(.18+.82*smoothstep(8.,110.,t));s+=T*sg*dt*(flu(q)*.42+SUNC*sv*g2*.50*bmk*step(q.z,texelFetch(uG,ivec2(clamp(q.xy-mapo.xy,vec2(0.),mapo.zw-1.)),0).r+118.));T*=exp(-sg*dt);}
 oC=vec4(s,T);}`);
  // the marched haze is dithered over 4 x 4 pixels: averaged back over the same 4 x 4, keeping to what is as far away
  comp = sh(`vec3 aces(vec3 x){x*=.72;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture(tC,u).rgb;float z=lin(texture(tD,u).r);vec2 q=u*sz-.5;vec4 s=vec4(0.);float w=0.;for(int i=-1;i<3;i++)for(int j=-1;j<3;j++){vec2 o=(floor(q)+vec2(i,j)+.5)/sz;float zz=lin(texture(tD,o).r);float k=1./(.02+abs(zz-z)/(z*.12+.4));k*=k;s+=texture(tS,o)*k;w+=k;}s/=w;
 c=aces((c*s.a+s.rgb)*ex);c=pow(c,vec3(1./2.2));vec2 v=u-.5;c*=1.-.35*dot(v,v);oC=vec4(c,1.);}`);
  quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), comp); quad.frustumCulled = false; PS = new THREE.Scene(); PS.add(quad); PC = new THREE.Camera();
}
const sz2 = new THREE.Vector2(), m4 = new THREE.Matrix4(), camC = new THREE.Vector3();
// the eye: haze from the hole's own notes (hole.light), exposure from what is in front of it. A fan of rays is walked
// through the rock and what each one meets is judged by the light there (turf counts most: it is what you play off), so
// a dark cave opens up slowly and daylight closes it down, but a dark place still looks darker than a light one
let look = 0, want = 1; const vA = new THREE.Vector3(), vB = new THREE.Vector3();
function meter(camera) {
  const { C } = G, { inv } = NOW, tan = Math.tan(camera.fov * Math.PI / 360) * 0.86; let s = 0, w = 0; const hi = [];
  for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) {
    vA.set((i - 3) / 3 * tan * Math.min(camera.aspect, 2.2), (j - 2) / 2 * tan, -1).normalize().transformDirection(camera.matrixWorld).transformDirection(inv); vB.copy(camC);
    let L = 1.1, sky = true;
    for (let n = 0, t = 0; n < 70 && t < 460; n++) {
      const a = C.airAt(vB.x, vB.y, vB.z);
      if (a < 0.2) { const g = C.hAt(C.G, vB.x, vB.y), u = C.hAt(C.S, vB.x, vB.y), up = Math.abs(vB.z - u) < 3, gr = up || Math.abs(vB.z - g) < 3, e = gr ? groundLight(vB.x, vB.y, up) : airLight(vB.x, vB.y, vB.z + 1);
        L = (gr ? 0.105 : 0.26) * ((e[0] + e[1] + e[2]) / 3 * (gr ? 1.1 : 0.9) + e[3] * (gr ? 3.6 : 2.4)); sky = false; hi.push(L); break; }
      if (vB.z > 188 && vA.z > 0) break;
      const d = Math.max(1.6, Math.min(12, a * 0.9)); vB.addScaledVector(vA, d); t += d;
    }
    const k = (j < 2 ? 1.6 : 1) * (Math.abs(i - 3) < 2 ? 1.5 : 1) * (sky ? 0.35 : 1); s += Math.log(L + 0.004) * k; w += k;
  }
  hi.sort((a, b) => b - a); const top = hi.length ? hi[Math.min(hi.length - 1, hi.length * 0.22 | 0)] : 1;   // and no more than about a fifth of it burnt out
  return Math.min(NOW.h.dark || 3.6, 0.34 / top, Math.max(0.34, 0.29 * Math.exp(-0.7 * s / w)));
}
function groundLight(X, Y, up) { const { M, lmG, lmS, w2, h2 } = G, [X0, Y0] = M.map, i = (Math.min(h2 - 1, Math.max(0, (Y - Y0) / 2 | 0)) * w2 + Math.min(w2 - 1, Math.max(0, (X - X0) / 2 | 0))) * 4, m = up ? lmS : lmG; return [sq(m[i]), sq(m[i + 1]), sq(m[i + 2]), sunAt(X, Y, up)]; }
function adjust(dt, camera) {
  let w = 0, den = 0, bmk = 0;
  for (const [x, y, z, , d, b] of NOW.light) { const k = 1 / (4 + (camC.x - x) ** 2 + (camC.y - y) ** 2 + 2 * (camC.z - z) ** 2) ** 1.2; w += k; den += d * k; bmk += b * k; }
  den /= w; bmk /= w; look -= dt; if (look <= 0 || !eye.ready) { want = meter(camera); look = 0.3; }
  const u = eye.ready ? 1 - Math.exp(-dt * 1.8) : 1; eye.ex += (want - eye.ex) * u; eye.den += (den - eye.den) * u; eye.bmk += (bmk - eye.bmk) * u; eye.ready = true;
}
// plan: the whole hole from above, with the roof lifted off
export function render(renderer, scene, camera, dt = 1 / 30, plan = false) {
  if (!NOW) { renderer.render(scene, camera); return; }
  if (!quad) passes();
  renderer.getDrawingBufferSize(sz2); const w = sz2.x, h = sz2.y, ds = LOW ? 3 : 2.5, sw = Math.max(8, Math.round(w / ds)), sh = Math.max(8, Math.round(h / ds));
  if (!RT || RT.width !== w || RT.height !== h) {
    if (RT) { RT.depthTexture.dispose(); RT.dispose(); ST.dispose(); }
    RT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, samples: window.__lowq ? 0 : 4 }); RT.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    ST = new THREE.WebGLRenderTarget(sw, sh, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  }
  camera.updateMatrixWorld(); vB.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(NOW.inv); if (vB.distanceToSquared(camC) > 400) eye.ready = false; camC.copy(vB); G.U.cam.value.copy(camC);   // a cut to another view: the eye is already used to it NOW.dome.position.copy(camC);
  G.U.px.value = 2 * Math.tan(camera.fov * Math.PI / 360) / h; adjust(dt, camera);
  if (plan !== NOW.plan) { NOW.plan = plan; eye.ready = false; const off = NOW.h.top && !NOW.h.levels ? [] : ['rock', 'surf', 'hills', 'vine', 'fall', 'crystal', 'tree', 'fern', 'dome']; for (const o of NOW.W.children) o.visible = !(plan && off.includes(o.name)); }
  if (plan) { eye.ex = NOW.h.top && !NOW.h.levels ? 0.45 : 5; eye.den = 0; }
  const bg = scene.background; scene.background = null; renderer.setRenderTarget(RT); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera); const info = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
  m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert().premultiply(NOW.inv);
  for (const m of [scat, comp]) { const u = m.uniforms; u.tC.value = RT.texture; u.tD.value = RT.depthTexture; u.tS.value = ST.texture; u.ivp.value.copy(m4); u.uZ.value.set(camera.near, camera.far); u.ex.value = eye.ex; u.den.value = eye.den; u.bmk.value = eye.bmk; u.sz.value.set(sw, sh); }
  quad.material = scat; renderer.setRenderTarget(ST); renderer.render(PS, PC); quad.material = comp; renderer.setRenderTarget(null); renderer.render(PS, PC); scene.background = bg; NOW.info = info; window.__caveInfo = info;
}

/* ---------- the corner map and what the ground is called ---------- */
const kAt = (h, x, z) => { const F = h.field, i = Math.min(F.nx - 1, Math.max(0, Math.round(x - F.x0))), j = Math.min(F.nz - 1, Math.max(0, Math.round(z - F.z0))); return F.m[j * F.nx + i]; };
export function mapPaint(T, h) {
  const { C } = G, { toCourse } = frameMath(h.frame), P = { rough: '#3f6a2c', fairway: '#6fb04a', fringe: '#7aba50', green: '#9bdc68', tee: '#86b456', sand: '#e9dcb4', waste: '#dccfa6', water: '#2f8f98', firstcut: '#4f8436' };
  return (x, z) => {
    const s = T.surfaceAt(x, z); if (s === 'water') return kAt(h, x, z) === 9 ? '#0f1417' : P.water; if (P[s]) return P[s];
    const [X, Y] = toCourse(x, z), y = T.groundAt(x, z) + h.frame.base;
    return C.airAt(X, Y, y + 6) < 1 && !(h.top && y > 70) ? '#1d1b18' : '#6d6352';
  };
}
export function lieName(h, x, z) { return h.top && !h.levels ? 'Stone' : 'Cave floor'; }
export function isLost(h, x, z) { return kAt(h, x, z) === 9; }
// is there open air from one spot to another (hole frame), and room to stand at the first?
export function clearOf(a, b) {
  const { C } = G, { fm } = NOW, base = NOW.h.frame.base, at = (x, y, z) => { const [X, Y] = fm.toCourse(x, z); return C.airAt(X, Y, y + base); };
  if (at(a.x, a.y, a.z) < 1.5) return false;
  for (let t = 0.1; t < 0.9; t += 0.1) if (at(a.x + (b.x - a.x) * t, a.y + (b.y + 1.5 - a.y) * t, a.z + (b.z - a.z) * t) < 0) return false;
  return true;
}
