// Emberfell's shaders (drawn by ember-world.js; global THREE). Everything is lit here, not by Three's lights: the low sun from a
// map worked out ahead of time (uS, uT2), the open sky (uA), the lava's own light on what stands near it (uG), the haze (fin4);
// every fragment comes out finished (tone mapped, sRGB). Course axes: Z up.
export const LIB = `precision highp float;uniform float uT;
uniform sampler2D uA,uG,uN,alb,cd,gd,td,tuf,mM,sky,crust,plume,steam,wisp;uniform highp sampler2D uS,uT2;uniform vec3 sun,cam;uniform vec4 mapo;uniform float planL;
const vec3 SUNC=vec3(5.4,3.45,1.95);const vec3 SKYC=vec3(.74,.70,.95);
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture(uN,(i+f+.5)/256.).r;}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.29+vn(p*4.3+3.)*.16;}
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 muv(vec2 p){return (p-mapo.xy+.5)/mapo.zw;}
bool inmap(vec2 q){return q.x>.002&&q.y>.002&&q.x<.998&&q.y<.998;}
float open(vec3 p){vec2 q=muv(p.xy);return inmap(q)?textureLod(uA,q,0.).r:.95;}
// how much of the sun gets here: the ground's own shade, then the trees'
float shade(vec3 p,vec3 n){vec2 q=muv(p.xy+n.xy*1.6);if(!inmap(q))return 1.;float z=p.z+n.z*.3+.15;float s=smoothstep(-.35,.5,z-textureLod(uS,q,0.).r);float t=textureLod(uT2,q,0.).r;if(z-t>.5||s<.01)return s;return s*mix(.18+.55*smoothstep(.50,.62,fb(p.xy*.62+p.z*.4)),1.,smoothstep(-1.4,.5,z-t));}
vec3 skyc(vec3 d){float u=fract(atan(d.y,d.x)/6.28318),v=(1.5708-asin(clamp(d.z,-1.,1.)))/1.7108;vec3 c=pow(textureLod(sky,vec2(u,1.-min(v,.905)),0.).rgb,vec3(2.2))*2.4;return c+vec3(1.,.62,.3)*4.*smoothstep(.9994,.9998,dot(d,sun));}
vec3 amb(vec3 p,vec3 n){float o=open(p+n*2.6);float w=.5+.5*dot(normalize(n.xy+1e-4),normalize(sun.xy))*length(n.xy);return SKYC*o*(.55+.33*n.z+.28*(w-.5))+vec3(.62,.40,.24)*o*(1.-n.z)*.22+vec3(.34,.26,.26)*(1.-o)*.34;}
// the lava lights what faces it
vec3 glow(vec3 p,vec3 n){vec2 q=muv(p.xy+n.xy*3.);if(!inmap(q))return vec3(0.);vec4 g=textureLod(uG,q,0.);float e=g.r*g.r*1.2,l=(g.g*255.-4.)*.5;vec3 d=vec3(g.ba*2.007-1.004,clamp((l-p.z)/22.,-.9,.35));float f=clamp(.30+.95*dot(n,d),.03,1.25);return vec3(1.,.225,.030)*e*f*7.8*exp(-max(0.,p.z-l-2.)/30.)*(.95+.05*sin(uT*1.7+p.x*.05+p.y*.04));}
`;
export const FIN = `in vec3 vP;in vec3 vN;in vec4 vE;out vec4 oC;
vec3 aces(vec3 x){x*=1.02;x=mix(vec3(dot(x,vec3(.3,.58,.12))),x,1.10);x=max(x,0.);return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2));}
vec3 air(vec3 c,vec3 p){vec3 d=p-cam;float L=length(d);d/=max(L,.01);float mu=max(0.,dot(d,sun));float T=exp(-L/3300.*exp(-max(0.,(cam.z+p.z)*.5-60.)*.004));vec3 hz=vec3(.40,.31,.36)+vec3(.95,.52,.24)*pow(mu,5.)*.7;return mix(hz,c,T);}
vec4 fin4(vec3 c,float a){if(isnan(c.r+c.g+c.b))c=vec3(.2);return vec4(aces(air(c,vP)),a);}
`;
export const V0 = `out vec3 vP;out vec3 vN;out vec4 vE;in vec4 aE;void main(){vP=position;vN=normal;vE=aE;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
// the ground: ash and ropy lava from the baked picture, with the scans' grain; mown grass from the distances in the mask
export const ground = `
#define TG(t,u,k) textureGrad(t,(u)*(k),gx*(k),gy*(k))
void main(){vec3 n=normalize(vN),p=vP;float dist=length(cam-p);vec2 q=p.xy,mu=muv(q),gx=dFdx(q),gy=dFdy(q);bool im=inmap(mu);vec3 m=im?(.5-textureLod(mM,mu,0.).rgb)*16.:vec3(8.);float fF=m.b,fG=m.g,fB=m.r;if(length(q-vec2(1450.,602.))<10.9)fG=8.;
 float n1=fb(q*.16),n2=vn(q*1.9),aa=max(fwidth(q.x)+fwidth(q.y),.05)*.6,near1=smoothstep(70.,8.,dist),sl=1.-n.z,mn=min(fF,fG);
 float tE=min(fF-5.6,fG-6.2);if(mn<7.95)tE+=(2.6*(vn(q*.5)-.5)*2.+1.4*(n2-.5))*smoothstep(7.9,6.6,mn)+smoothstep(7.,7.9,mn)*2.;
 float w=smoothstep(.8,-.8,tE)*(1.-smoothstep(.40,.58,sl)),mown=max(smoothstep(aa,-aa,fF),smoothstep(aa,-aa,fG-2.6)),bk=smoothstep(aa,-aa,fB);vec3 nat=vec3(0.),bn=n,c=vec3(0.);
 // rock: not worked out under grass
 if(max(w,mown)<.995){float g0=dot(TG(gd,q,.3226).rgb,vec3(.33)),k0=dot(TG(cd,q,.1111).rgb,vec3(.33)),g1=.456;if(dist>40.)g1=dot(TG(gd,q+4.,.0769).rgb,vec3(.33));
  vec3 base=pow(TG(alb,(clamp(mu,.002,.998)*mapo.zw),1./mapo.zw).rgb,vec3(2.2))*.32;nat=base*mix(1.,pow(g0*2.19,1.5)*pow(k0*2.06,1.5)*(.55+.99*g1),.85);
  if(dist<160.){float rp=abs(fract(fb(q*.55+vec2(vn(q*.2)*3.,0.))*6.)-.5)*2.;float bare=smoothstep(.10,.05,dot(base,vec3(.4,.4,.2)));nat*=mix(1.,.55+.8*rp,near1*.7*bare);
   vec2 dx=vec2(dFdx(k0),dFdy(k0))*2.2+vec2(dFdx(g0),dFdy(g0))*1.6;float dt=gx.x*gy.y-gx.y*gy.x;vec2 gr=abs(dt)>1e-9?vec2(dx.x*gy.y-dx.y*gx.y,dx.y*gx.x-dx.x*gy.x)/dt:vec2(0.);bn=normalize(n-vec3(clamp(gr*.045,-.55,.55),0.)*smoothstep(160.,10.,dist));}
  float wl=smoothstep(.34,.55,sl);if(wl>.01){float al=abs(n.x)>abs(n.y)?p.y:p.x;vec2 wq=vec2(al,p.z);float bd=fb(vec2(p.z*.16,al*.01)+3.);vec3 rk=pow(dot(textureLod(cd,wq/11.,log2(max(1.,dist*.09))).rgb,vec3(.33))*2.06,2.)*mix(vec3(.030,.028,.031),vec3(.048,.024,.017),smoothstep(.55,.66,bd+.1*(n1-.5))*.8);nat=mix(nat,rk,wl);}}
 c=nat;
 if(max(w,mown)>.005){float tA=TG(td,q,.588).g,tC=TG(td,q,.11).g,tB=.5,tD=.5;if(dist<75.)tB=TG(td,q+.13,2.326).g;if(dist<15.)tD=TG(td,q+.13,4.762).g;
  float blade=mix(1.,.30+tB*1.4,near1)*mix(1.,.40+tD*1.2,smoothstep(14.,2.,dist))*mix(1.,.62+tA*.76,smoothstep(160.,20.,dist))*(.86+.28*tC);
  vec3 rough=mix(vec3(.036,.060,.013),vec3(.066,.068,.020),smoothstep(.42,.74,vn(q*.3+5.))*.75)*(.42+1.15*tA)*(.8+.45*n1)*mix(1.,.55+tB*.9,near1);
  float mow=smoothstep(-.12,.12,sin((q.x*.80+q.y*.60)*3.14159/7.5));
  vec3 fair=mix(vec3(.030,.072,.014),vec3(.042,.094,.018),mow)*blade*(.90+.2*n1);vec3 grn=mix(vec3(.054,.120,.026),vec3(.062,.134,.029),smoothstep(-.1,.1,sin(q.x*3.14159/1.7)))*(.93+.14*tA)*mix(1.,.62+tB*.76,near1);
  vec3 coll=vec3(.044,.090,.018)*blade;float cut=smoothstep(aa,-aa,fF);c=mix(c,rough,w);c=mix(c,fair,cut);c*=1.-.30*smoothstep(.55,0.,abs(fF-.28))*(1.-cut)*w;c=mix(c,coll,smoothstep(aa,-aa,fG-2.6));c=mix(c,grn,smoothstep(aa,-aa,fG));}
 if(fB<.7){vec3 sc=(q.x>1100.&&q.x<1500.)?vec3(.21,.060,.036):(q.x>1500.||(q.x>540.&&q.x<1100.))?vec3(.225,.205,.205):vec3(.036,.034,.040);vec3 sand=sc*(.82+.34*vn(q*2.6))*(.94+.10*sin((q.x*.6+q.y)*16.)*near1);c=mix(c,vec3(.016,.026,.007),smoothstep(.62,.12,fB)*(1.-bk)*.8);c=mix(c,sand,bk);}
 n=normalize(mix(n,bn,1.-max(w,mown)));float sv=shade(p,normalize(vN));vec3 L=amb(p,n)+SUNC*max(0.,dot(n,sun))*sv+glow(p,n);
 if(planL>.5)L=vec3(3.4)*(.45+.75*max(0.,dot(n,normalize(vec3(-.5,.5,.7)))));
 vec3 col=c*L;if(p.z<2.&&q.x<460.){float wet=smoothstep(1.7,.35,p.z);vec3 v=normalize(p-cam);col+=skyc(reflect(v,vec3(0.,0.,1.)))*wet*(.04+.5*pow(1.-max(0.,-v.z),5.));}
 oC=fin4(col,1.);}`;
// a basalt column. vE: along the face (0..1 between corners), metres below its top, its own number, 1 on the top
export const column = `void main(){vec3 n=normalize(vN),p=vP;float dist=length(cam-p),id=vE.z;vec3 c;
 vec3 base=pow(texture(alb,clamp(muv(p.xy),.002,.998)).rgb,vec3(2.2))*.32;
 if(vE.w>.5){float g=dot(texture(gd,p.xy/3.1).rgb,vec3(.33));c=mix(vec3(.040,.037,.040),base,.55)*pow(g*2.19,1.5)*(.8+.4*id);}
 else{float al=dot(p.xy,vec2(-n.y,n.x))+id*40.;vec2 w=vec2(al,p.z);vec3 t=texture(cd,vec2(al/3.6,p.z/15.)).rgb,t2=texture(cd,w/8.+id).rgb;float g=pow(dot(t,vec3(.33))*dot(t2,vec3(.33))*4.25,1.3);
  float bed=fb(vec2(p.z*.17+1.1*fb(p.xy*.012),p.x*.004)+3.),rs=smoothstep(.50,.66,bed+.16*(id-.5)+.10*(fb(w*.35)-.5));
  c=mix(vec3(.028,.0265,.030),vec3(.046,.0235,.0175),rs*.62)*(.15+.85*g)*(.70+.60*id);
  float jt=smoothstep(.05,.0,abs(fract(p.z*(.30+.12*id)+id*7.+.05*fb(w*2.))-.5)/(.30+.12*id)*.55)*smoothstep(130.,30.,dist);c*=1.-.45*jt;
  float ed=min(vE.x,1.-vE.x);c*=mix(1.,.34+.66*smoothstep(0.,.13,ed),smoothstep(420.,60.,dist)*.9);c*=1.+.35*smoothstep(1.2,0.,vE.y);
  c=mix(c,vec3(.050,.058,.022),smoothstep(2.4,0.,vE.y)*smoothstep(.52,.68,fb(p.xy*.35))*.6);
  n=normalize(n+vec3(-n.y,n.x,0.)*((t.g-t2.r)*.9+(vE.x-.5)*.55));}
 float sv=shade(p,normalize(vN)*vec3(1.6,1.6,1.));vec3 L=amb(p,n)+SUNC*max(0.,dot(n,sun))*sv+glow(p,n);if(planL>.5)L=vec3(3.)*(.45+.75*max(0.,dot(n,normalize(vec3(-.5,.5,.7)))));oC=fin4(c*L,1.);}`;
export const HEAT = `vec3 hot(float h){return mix(mix(mix(vec3(0.),vec3(.16,.009,.0012),smoothstep(0.,.20,h)),vec3(1.7,.13,.006),smoothstep(.18,.52,h)),mix(vec3(3.2,.42,.022),vec3(5.2,1.25,.10),smoothstep(.85,1.3,h)),smoothstep(.50,.92,h));}`;
// molten. vE.x metres in from the bank, vE.y 0 lake, 1 river, 2 crack, 3 vent, 4 skylight
export const lava = HEAT + `void main(){vec3 p=vP;float dist=length(cam-p),kd=floor(vE.y+.5),in_=vE.x;if(in_<-1.6)discard;vec2 q=p.xy;vec2 wob=vec2(vn(q*.12+uT*.03),vn(q*.12+9.-uT*.025))-.5;
 vec2 fl=kd<.5?vec2(-.05,-.012)*uT:kd<1.5?vec2(-.55,.06)*uT:vec2(.08,.05)*uT;float sc=kd<.5?64.:kd<1.5?34.:16.;vec2 u=(q-fl)/sc+wob*.05;
 vec3 a=texture(crust,u).rgb,b=texture(crust,u*1.7+.37).rgb;float eg=smoothstep(7.,0.,in_)*.5+(kd>.5?.30:0.)+(kd>1.5?.30:0.);float br=.5+.5*sin(uT*.5+vn(q*.06)*12.);
 float h=a.r*(.82+.35*eg)+b.g*(.20+.35*eg)+smoothstep(.80,.30,1.-(a.b*.62+eg*.55+.10*br))*.62*(.55+.6*vn(q*.5+uT*.2));h=mix(h,h*.6+.24,smoothstep(150.,900.,dist));
 vec3 v=normalize(p-cam);vec3 cr=vec3(.020,.015,.016)*(.5+1.6*texture(gd,q/5.).r)*(SKYC*.7+SUNC*sun.z*shade(p,vec3(0.,0.,1.)))+skyc(reflect(v,vec3(0.,0.,1.)))*.025;
 vec3 c=cr*smoothstep(.7,.1,h)+hot(h)*(.95+.08*br);oC=fin4(c,1.);}`;
export const fall = HEAT + `void main(){vec2 u=vE.xy;float w=min(u.x,1.-u.x);float a=texture(crust,vec2(u.x*.42,u.y*.30+uT*.055)).r,b=texture(crust,vec2(u.x*.9+.3,u.y*.55+uT*.085)).g,c=vn(vec2(u.x*22.,u.y*5.+uT*1.1));float h=.56+.50*c-.30*(1.-a)*step(.2,c)+.3*b-.6*smoothstep(.12,0.,w+.09*(vn(vec2(u.y*9.+uT,3.))-.5));if(w<.05*vn(vec2(u.y*7.+uT*.6,1.)))discard;oC=fin4(hot(h)*1.15,1.);}`;
export const sea = `void main(){vec3 p=vP;if(p.x>mapo.x+1.&&p.y>mapo.y+1.&&p.x<mapo.x+mapo.z-2.&&p.y<mapo.y+mapo.w-2.&&vE.y>.5)discard;vec3 v=normalize(p-cam);float dist=length(p-cam);vec2 q=p.xy;float d=vE.x;float k=smoothstep(900.,20.,dist)*.9+.1;
 vec2 f1=q*vec2(.10,.045)+vec2(uT*.10,uT*.02),f2=q*vec2(.31,.17)+vec2(uT*.22,-uT*.05);float e=.7;vec3 n=normalize(vec3((fb(f1)-fb(f1+vec2(e*.1,0.)))*2.4+(fb(f2)-fb(f2+vec2(e*.31,0.)))*.55,(fb(f1)-fb(f1+vec2(0.,e*.045)))*2.4+(fb(f2)-fb(f2+vec2(0.,e*.17)))*.55,1./k*.9));
 vec3 r=reflect(v,n);r.z=abs(r.z)+.02;float fr=.03+.97*pow(1.-max(0.,dot(-v,n)),5.);vec3 c=mix(vec3(.012,.034,.050)*(SKYC*1.1+SUNC*.25),vec3(.05,.085,.09)*(SKYC+SUNC*.25),smoothstep(-26.,-1.,d));vec3 rc=skyc(r)*.85+SUNC*3.*pow(max(0.,dot(r,sun)),340.);c=mix(c,rc,clamp(fr,0.,1.));
 if(vE.y<.5){float set=fract((d+7.*(fb(q*.03)-.5)*2.)/21.-uT*.045);float ln=smoothstep(.12,0.,abs(set-.5)*1.1)*smoothstep(-60.,-6.,d)*smoothstep(.36,.60,fb(q*.21+uT*.05));float sw=smoothstep(-5.+2.*sin(uT*.6+q.y*.05),-.5,d)*smoothstep(.34,.60,fb(q*.5+vec2(uT*.12,0.)));float fo=clamp(ln*.8+sw,0.,1.)*(.55+.45*fb(q*1.7));c=mix(c,vec3(.72,.70,.72)*(SKYC*.7+SUNC*sun.z*shade(p,vec3(0.,0.,1.))),fo);}
 oC=fin4(c,1.);}`;
export const VI = `in vec4 aP;in vec4 aQ;out vec3 vP;out vec3 vN;out vec4 vE;out vec2 vU;void main(){float c=cos(aP.w),s=sin(aP.w);vec3 q=position*vec3(aQ.x,aQ.x,aQ.y);vec3 w=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z)+aP.xyz;vP=w;vN=vec3(normal.x*c-normal.y*s,normal.x*s+normal.y*c,normal.z);vE=vec4(aQ.zw,position.z,aP.w);vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);}`;
export const tuft = `in vec2 vU;void main(){float k=vE.x;vec4 c=texture(tuf,vec2((mod(k,4.)+vU.x)/4.,vU.y));if(c.a<.38)discard;vec3 al=pow(c.rgb/max(c.a,.3)*.95,vec3(1.8))*mix(vec3(.155,.140,.062),vec3(.105,.125,.058),fract(vE.w*7.3))*(.55+.8*vE.y);vec3 p=vP;float sv=shade(p,vec3(0.,0.,.6));float ao=.30+.70*vE.z;oC=fin4(al*(amb(p,vec3(0.,0.,1.))*ao+SUNC*sv*(.25+.40*vE.z)+glow(p,vec3(0.,0.,1.))*1.5),1.);}`;
export const TV = `in vec4 aP;in vec4 aQ;in vec3 aN;out vec3 vP;out vec3 vN;out vec4 vE;out vec2 vU;void main(){float c=cos(aP.w),s=sin(aP.w);vec3 q=position*vec3(aQ.y,aQ.y,aQ.x);q.x+=q.z*q.z*.035;vP=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z)+aP.xyz;vec3 n=normal;vN=vec3(n.x*c-n.y*s,n.x*s+n.y*c,n.z);vE=vec4(aQ.z,aQ.w,aN.x,aN.y);vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
// an ʻōhiʻa: small grey-green leaves, some with red blossom
export const tree = `in vec2 vU;uniform sampler2D lft;void main(){vec3 n=normalize(vN);if(vU.x<-.5){vec3 p=vP;vec3 c=vec3(.080,.066,.056)*(.5+.9*texture(gd,vec2(p.x+p.y,p.z*.4)/1.7).r);oC=fin4(c*(amb(p,n)*.7+SUNC*max(0.,dot(n,sun))*shade(p,n)),1.);return;}
 vec4 c=texture(lft,vU);if(c.a<.4)discard;vec3 v=normalize(cam-vP);float hue=fract(vE.y*5.7);vec3 al=pow(c.rgb,vec3(2.))*mix(vec3(.17,.19,.14),vec3(.24,.22,.12),smoothstep(.5,1.,hue))*(.62+.6*hue);float red=step(.80,fract(vE.y*13.1))*smoothstep(.52,.66,fract(vE.w*9.7))*smoothstep(.45,.9,vE.z);al=mix(al,vec3(.21,.026,.016)*(.4+c.g),red*.75);
 float sv=shade(vP+n*.8,n);float w=clamp(dot(n,sun)*.62+.38,0.,1.);float tr=pow(max(0.,dot(-v,sun)),3.)*.9;oC=fin4(al*(amb(vP,n)*(.30+.75*vE.z)*1.1+SUNC*sv*(w*.60+tr*.35)*(.45+.55*vE.z)),1.);}`;
export const rock = `in vec2 vU;void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(n,cam-vP)<0.)n=-n;vec3 g3=normalize(vN);n=normalize(n+g3*.8);vec3 p=vP;float g=dot(texture(cd,(p.xy+p.z*vec2(.7,.4))/3.3).rgb,vec3(.33))*dot(texture(gd,(p.yx+p.z)/1.7).rgb,vec3(.33))*4.5;vec3 t=mix(vec3(.056,.052,.055),vec3(.082,.044,.032),step(.80,vE.y))*(.15+1.1*g)*(.75+.5*vE.y);oC=fin4(t*(amb(p,n)+SUNC*max(0.,dot(n,sun))*shade(p,n)+glow(p,n)),1.);}`;
// built things: vE.rgb the colour, vE.w how much light it gives off itself
export const built = `void main(){vec3 n=normalize(vN),p=vP;float al=abs(n.x)>abs(n.y)?p.y:p.x;float g=dot(texture(cd,vec2(al,p.z)/2.6+n.z*p.xy/3.).rgb,vec3(.33));vec3 c=vE.rgb*(vE.w>0.?1.:.55+1.1*g);vec3 L=amb(p,n)+SUNC*max(0.,dot(n,sun))*shade(p,n)+glow(p,n);float mul=smoothstep(.04,.07,abs(fract(al/1.6)-.5))*smoothstep(.03,.05,abs(fract(p.z/1.5)-.5));oC=fin4(c*L*(vE.w>0.?.2:1.)+vE.rgb*vE.w*(.45+.55*mul),1.);}`;
export const far = `void main(){vec3 p=vP,n=normalize(vN);vec3 c=pow(texture(alb,clamp(muv(p.xy),.004,.996)).rgb,vec3(2.2))*.32;c=mix(c,vec3(.045,.055,.026)*(.6+.8*fb(p.xy*.02)),.6);oC=fin4(c*(amb(p,n)+SUNC*max(0.,dot(n,sun))),1.);}`;
export const dome = `void main(){vec3 d=normalize(vN);vec3 c=skyc(d);float mu=max(0.,dot(d,sun));vec3 hz=vec3(.40,.31,.36)+vec3(.95,.52,.24)*pow(mu,5.)*.7;c=mix(c,hz,exp(-max(d.z,0.)*16.)*.75);oC=vec4(aces(c),1.);}`;
// smoke, cards that face you. aP: the foot and the width, aQ: height, kind, strength
export const VS = `in vec4 aP;in vec4 aQ;uniform vec3 cam;out vec3 vP;out vec3 vN;out vec4 vE;out vec2 vU;void main(){vec2 d=normalize(aP.xy-cam.xy+1e-4);vec3 r=vec3(d.y,-d.x,0.);vP=aP.xyz+r*position.x*aP.w+vec3(0.,0.,position.y*aQ.x);vN=vec3(-d,0.);vE=vec4(aQ.yzw,0.);vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const smoke = `in vec2 vU;void main(){float k=floor(vE.x+.5);vec2 u=vU;float t=uT*(k<.5?.004:k<1.5?.010:.05);vec2 w=vec2(vn(vec2(u.x*5.,u.y*7.-t*30.))-.5,vn(vec2(u.x*5.+9.,u.y*7.-t*30.))-.5)*(k<.5?.018:.06)*smoothstep(0.,.3,u.y);u=clamp(u+w,.004,.996);vec4 c=k<.5?texture(plume,u):k<1.5?texture(steam,u):texture(wisp,u);float near=smoothstep(10.,45.,length(cam-vP));vec3 l=pow(c.rgb,vec3(2.2))*(k<.5?2.3:2.0);if(k>1.5)c.a*=1.5*(.75+.25*vn(vec2(vU.x*3.,vU.y*5.-uT*.9)));oC=fin4(l,min(c.a,1.)*vE.y*near);}`;
export function leaves() {let s=5;const r=()=>(s=(s*16807)%2147483647)/2147483647;const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');for(let q=0;q<4;q++){const ox=(q%2)*256+128,oy=(q>>1)*256+128;for(let i=0;i<520;i++){const a=r()*6.283,d=Math.pow(r(),.62)*108,px=ox+Math.cos(a)*d,py=oy+Math.sin(a)*d*.86,l=4+r()*6,g=95+r()*110+(-Math.sin(a)*d)*.35;x.save();x.translate(px,py);x.rotate(r()*6.283);x.fillStyle=`rgb(${g*(.66+.2*r())|0},${g|0},${g*.42|0})`;x.beginPath();x.ellipse(0,0,l,l*.5,0,0,7);x.fill();x.restore();}}
const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t;}
