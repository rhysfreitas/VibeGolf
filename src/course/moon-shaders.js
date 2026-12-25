// Moonfall's shaders (drawn by moon-world.js; global THREE). Everything is lit here, not by Three's lights: the moonlight, the open
// sky and the glow of the crystal were worked out ahead of time (light*.webp, and with each corner of the moon's pieces), the haze
// comes from distance. Every fragment comes out finished (tone mapped, sRGB). Land axes: Z up, X east, Y north. The colours are the
// still pictures' (tools/moonfall/still.py), so a change of colour goes in both.
export const LIB = low => `precision highp float;precision highp int;
uniform float uT;uniform sampler2D uN,grT,crT,xtT,vnT,moonT,clT,slT,moT;uniform vec3 key,moon,cam;
const vec3 KEYC=vec3(.60,.69,.81),AMB=vec3(.135,.195,.330),GLOW=vec3(.30,.68,1.10),FOGC=vec3(.024,.040,.082);
#define LOWQ ${low ? 1 : 0}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture(uN,(i+f+.5)/256.).r;}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.29+vn(p*4.3+3.)*.16;}
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float sq(float x){return x*x;}
`;
export const SKY = `
// the night: a deep blue that thins to haze, a belt of dust off the broken moon, stars, and the moon itself (moon.webp)
vec3 skyc(vec3 d,float sharp){float z=d.z,m=max(0.,dot(d,moon));vec3 c=mix(FOGC,vec3(.0022,.0050,.0165),smoothstep(-.02,.55,z));c+=vec3(.62,.80,1.)*(pow(m,70.)*.13+pow(m,7.)*.028);
 vec3 q=d-moon;float al=dot(q,vec3(.0023,.9218,.3877)),ac=dot(q,vec3(.3225,-.3676,.8722));float w=.030+abs(al)*.055;c+=vec3(.60,.74,1.)*.55*exp(-sq(ac/w))*exp(-2.6*abs(al))*smoothstep(.28,.75,fb(vec2(al*7.,ac*60.+9.)))*smoothstep(.2,.6,m);
 if(sharp>.5){vec3 f=moon,r=normalize(vec3(f.y,-f.x,0.)),u=cross(r,f);float k=dot(d,f);vec4 t=vec4(0.);if(k>.3){vec2 v=vec2(dot(d,r),dot(d,u))/k/.60086;if(abs(v.x)<1.&&abs(v.y)<1.){t=texture(moonT,vec2(.5+.5*v.x,.5-.5*v.y));t.rgb=pow(t.rgb,vec3(2.2))*2.4;}}
  vec2 s=vec2(atan(d.y,d.x)*95.,d.z*105.),i=floor(s);float h=h1(i);vec2 o=vec2(h1(i+3.7),h1(i+9.1))*.7+.15;float st=pow(h,60.)*smoothstep(.16,.0,length((s-i-o)*vec2(sqrt(max(.05,1.-z*z)),1./max(.3,sqrt(1.-z*z)))))*(1.+2.*smoothstep(.45,.7,fb(d.xy*3.+4.)));c+=vec3(.85,.92,1.)*st*2.6*smoothstep(.03,.3,z)*(1.-t.a);c=mix(c,t.rgb+c*.25,t.a);}
 return c;}
`;
export const FIN = `in vec3 vP;in vec3 vN;in vec4 vE;out vec4 oC;
vec3 tone(vec3 x){x*=2.75;x=vec3(dot(x,vec3(.8425,.0784,.0792)),dot(x,vec3(.0423,.8785,.0792)),dot(x,vec3(.0424,.0784,.8791)));x=clamp((log2(max(x,vec3(1e-6)))+12.47393)/16.5,0.,1.);vec3 a=x*x,b=a*a;x=15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232;x=pow(max(x,vec3(0.)),vec3(1.30));float l=dot(x,vec3(.2126,.7152,.0722));x=l+(x-l)*1.22;return clamp(vec3(dot(x,vec3(1.1969,-.0980,-.0990)),dot(x,vec3(-.0529,1.1519,-.0990)),dot(x,vec3(-.0530,-.0980,1.1511))),0.,1.);}
vec3 haze(vec3 c,vec3 p){float L=length(p-cam),k=.55+1.5*exp(-max(p.z,0.)/70.);return mix(c,FOGC*1.15,1.-exp(-max(0.,L-120.)/7500.*k));}
vec4 fin(vec3 c,float a){if(isnan(c.r+c.g+c.b))c=vec3(.05);return vec4(tone(haze(c,vP)),a);}
// the light at a spot of a map: a the moonlight that gets there, b the open sky, c the glow
vec3 lit(vec3 c,float nl,vec3 l){return c*(KEYC*nl*l.x+AMB*l.y+GLOW*l.z);}
`;
// a map of the ground: heights and which way it faces, the light (four bands one over the other), what is mown, what it is made of
export const MAP = `uniform highp sampler2D uG;uniform sampler2D uL,uM,uK;uniform vec4 box;uniform vec2 cell;uniform vec4 cut;
vec4 lightAt(vec2 q){vec2 n=box.zw,g=clamp((q-box.xy)/cell.x+.5,vec2(.5),n-.5)/n;vec4 l;for(int k=0;k<4;k++)l[k]=texture(uL,vec2(g.x,(g.y+float(k))*.25)).r;l.z=l.z*l.z*2.;return l;}
vec2 uvK(vec2 q){return ((q-box.xy)/cell.x+.5)/box.zw;}
vec2 uvM(vec2 q){return ((q-box.xy)/cell.y+.5)/vec2(textureSize(uM,0));}
`;
export const V0 = `out vec3 vP;out vec3 vN;out vec4 vE;void main(){vP=position;vN=normal;vE=vec4(0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const VN = `in vec4 aN;out vec3 vP;out vec3 vN;out vec4 vE;void main(){vP=position;vN=vec3(aN.xy,sqrt(max(.01,1.-dot(aN.xy,aN.xy))));vE=vec4(aN.zw,0.,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
// a turned frame from the way a picture runs over the surface, for the bumps in it
const BUMP = `vec3 bend(vec3 n,vec3 p,vec2 uv,vec2 t){vec3 a=dFdx(p),b=dFdy(p);vec2 c=dFdx(uv),d=dFdy(uv);float k=c.x*d.y-c.y*d.x;if(abs(k)<1e-12)return n;vec3 T=(a*d.y-b*c.y)/k,B=(b*c.x-a*d.x)/k;return normalize(n-normalize(T-n*dot(T,n))*t.x*-1.-normalize(B-n*dot(B,n))*t.y*-1.);}
`;
const CRUST = `
// crust: gray, pitted at every size
vec3 crust(vec2 m,float fp,out vec2 t){vec3 a=texture(crT,m/61.).rgb,b=texture(crT,m/13.3+.3).rgb;float k=1.-smoothstep(.15,.9,fp);t=(a.rg-.5)*1.5+(b.rg-.5)*1.1*k;float al=a.b*.72+mix(.53,b.b,k)*.36;return mix(vec3(.25,.26,.29),vec3(.60,.61,.65),smoothstep(.28,.74,al+.16*(fb(m*.045)-.5)));}
`;
// scanned rock laid on a face the way it stands: big blocks of cliff, thin beds of slate in them close to. rgb: the bend, w how light
const ROCK = `
vec4 face(vec3 n,vec3 r,vec2 uv,float near){vec3 a=texture(clT,uv/23.).rgb,b=vec3(.5);if(near>0.)b=texture(slT,uv/6.7+.21).rgb;vec2 t=(a.rg-.5)*1.7+(b.rg-.5)*1.5*near;return vec4(r*t.x+vec3(0.,0.,1.)*t.y,a.b*.62+mix(.5,b.b,near)*.38);}
vec4 rockOn(vec3 n,vec3 p,float near){vec2 h=n.xy/max(1e-4,length(n.xy));vec2 w=smoothstep(.45,.85,abs(h));w/=w.x+w.y;float sx=h.x<0.?-1.:1.,sy=h.y<0.?-1.:1.,z=-(p.z+2.2*(fb(p.xy*.021)-.5));vec4 o=vec4(0.);
 if(w.x>0.)o+=w.x*face(n,vec3(0.,sx,0.),vec2(p.y*sx,z),near);if(w.y>0.)o+=w.y*face(n,vec3(-sy,0.,0.),vec2(-p.x*sy+9.,z),near);
 float up=smoothstep(.72,.92,n.z);if(up>0.){vec3 b=texture(slT,p.xy/7.3).rgb;o=mix(o,vec4((b.rg-.5)*1.4,0.,b.b),up);}return o;}
`;
export const ground = far => MAP + BUMP + CRUST + ROCK + `void main(){vec3 p=vP;vec2 q=p.xy;float dist=length(cam-p),fp=dist*.0016;vec3 n;vec3 L;float fF=-20.,fG=-20.,fB=-20.,crk=-16.,cr=0.,te=-6.,dust=0.;bool under=false;
${far ? ` n=normalize(vN);L=vec3(vE.x,.86,0.);` : ` if(q.x>cut.x&&q.y>cut.y&&q.x<cut.z&&q.y<cut.w)discard;vec4 g=texture(uG,uvK(q));vec4 l=lightAt(q);L=l.xyz;dust=l.w;under=g.w>.5&&p.z<g.z-1.2;
 if(under){n=normalize(cross(dFdx(p),dFdy(p)));if(n.z<0.)n=-n;L=vec3(0.,.22,.16);dust=0.;}else{n=vec3(g.xy,sqrt(max(.0009,1.-dot(g.xy,g.xy))));n=normalize(n);vec3 m=(texture(uM,uvM(q)).rgb-.5)*24.;fF=m.r;fG=m.g;fB=m.b;vec3 k=texture(uK,uvK(q)).rgb;crk=(k.r-.5)*32.;cr=k.g;te=(k.b-.5)*12.;}`}
 float sl=length(n.xy)/n.z,n1=fb(q*.013),n2=fb(q*.10),n3=fb(q*.9);vec3 gr=texture(grT,q/9.1).rgb,gs=texture(grT,q/2.3+.37).rgb;float nr=1.-smoothstep(12.,70.,dist),nm=1.-smoothstep(40.,260.,dist);vec3 mo=texture(moT,q/5.3).rgb,m2=texture(moT,q.yx/17.+.4).rgb;
 // heather and moor grass, rock where it is steep, dust thrown out of the trench, snow high up
 float hv=smoothstep(.40,.66,n1*.42+n2*.30+n3*.12+mo.g*.14+m2.r*.06);vec3 c=mix(vec3(.052,.080,.040),vec3(.088,.061,.084),hv);c=mix(c,vec3(.125,.142,.088),smoothstep(.40,.74,n3*.6+mo.r*.4)*.8);c*=mix(1.,.30+1.4*mix(mo.r,mo.g,hv),.35+.65*nm)*(.55+.9*m2.r);
 // rock is only worked out where it is steep enough to show, turf only where it is mown
 float ns=length(n.xy),sw=.45+.55*(1.-smoothstep(500.,1600.,dist));vec4 sc=vec4(0.,0.,0.,.5);vec3 rk=vec3(0.);if(ns>.22){sc=rockOn(n,p,1.-smoothstep(25.,150.,dist));
 float bd=fb(vec2(n2*1.2+q.x*.006,p.z*.55+n1*3.)),b2=fb(vec2(n1*2.+n2*.6,p.z*.035+n1*5.));rk=mix(mix(vec3(.060,.056,.056),vec3(.215,.196,.176),smoothstep(.32,.66,bd)),mix(vec3(.075,.072,.074),vec3(.170,.160,.150),smoothstep(.36,.62,b2)),smoothstep(160.,620.,dist));
 rk=mix(mix(rk,vec3(.150,.143,.140),.45),rk,.35)*mix(1.,.05+2.6*pow(max(sc.w,0.),1.45),sw);
 if(dist<900.&&ns>.35){float wt=smoothstep(.50,.70,fb(vec2((q.x+q.y)*.16,p.z*.018+3.)))*smoothstep(.6,.95,ns);rk*=1.-.50*wt*sw;float li=smoothstep(.52,.70,fb(q*.21+vec2(p.z*.17,4.)))*smoothstep(.50,.68,sc.w)*sw;rk=mix(rk,vec3(.215,.235,.175),li*.55);}}
 float rock=smoothstep(.42,.72,sl+.18*(n2-.5)*2.)*smoothstep(.16,.46,n2+.5*(sc.w-.35)+.25*smoothstep(.8,1.6,sl));c=mix(c,rk,rock);c=mix(c,vec3(.26,.28,.32)*(.55+.9*gr.b),dust*.55);
 float sn=smoothstep(330.,420.,p.z+90.*(fb(q*.0056)-.5))*(1.-smoothstep(.75,1.15,sl));sn=max(sn,smoothstep(250.,310.,p.z)*smoothstep(.52,.66,fb(q*.022+5.))*.8);c=mix(c,vec3(.62,.68,.80),sn);
 vec2 bt=(vec2(gr.r,gr.b)-.45)*.55*(1.-sn)*(1.-smoothstep(60.,260.,dist));vec3 bk=sc.xyz*rock*(1.-sn)*sw*1.7;bt*=1.-rock;
${far ? '' : ` if(cr>.02){vec2 t;vec3 cc=crust(q,fp,t);float k=smoothstep(.35,.65,cr);c=mix(c,cc,k);bt=mix(bt,t,k);}
 float ck=smoothstep(-2.6,-.4,crk+1.1*(n3-.5));c=mix(c,vec3(.30,.32,.36)*(.5+gr.b),smoothstep(-6.,-1.,crk)*.7);
 // what is mown: a first cut, the fairway in stripes under the moon, tees, greens, sand
 float aa=max(fwidth(q.x)+fwidth(q.y),.05)*.6,w1=smoothstep(-aa,aa,fF),w2=smoothstep(-aa,aa,fG),w3=smoothstep(-aa,aa,fB),w4=smoothstep(-aa,aa,te-.1),fc=smoothstep(-2.4,-1.5,fF+.7*(gs.r-.5))*(1.-.75*smoothstep(.3,.6,cr));
 c=mix(c,vec3(.060,.125,.055)*(.35+1.3*mo.r),fc*.85);if(max(max(w1,w2),max(w4,fG+2.3))>0.){float tf=mix(1.,.40+1.2*texture(moT,q/1.35).b,smoothstep(45.,5.,dist)*.8)*mix(1.,.62+.76*texture(moT,q.yx/4.1).b,smoothstep(120.,20.,dist))*(.86+.28*m2.b);float mw=smoothstep(-.12,.12,sin(dot(q,vec2(.86,.5))*.5067));vec3 fw=mix(vec3(.058,.148,.054),vec3(.082,.196,.068),mw)*tf*(.86+.28*n2);
 c=mix(c,fw,max(w1,smoothstep(-2.2-aa,-2.2+aa,fG)));c=mix(c,vec3(.074,.180,.072)*tf,w4);c=mix(c,mix(vec3(.165,.372,.128),vec3(.200,.430,.155),smoothstep(-.1,.1,sin(q.x*2.0944)))*(.94+.12*gr.g)*mix(1.,.7+.6*gs.g,nr),w2);}
 c*=1.-.55*smoothstep(-1.1,-.05,fB)*(1.-w3);c=mix(c,mix(vec3(.60,.63,.70),vec3(.76,.79,.86),n3)*(.92+.14*gs.g),w3);float cutg=max(max(max(w1,w2),max(w3,w4)),fc*.6);bt*=1.-cutg*.86;`}
 vec3 m=normalize(n+vec3(bt,0.)+bk);float nl=max(0.,dot(m,key));vec3 o=lit(c,nl,L*vec3(1.,1.+.5*(m.z-n.z),1.));
${far ? '' : ` if(ck>0.){float v=abs(fb(q*.42+p.z*.16)-.5),v2=abs(fb(q*1.3+p.z*.4+9.)-.5),dn=smoothstep(.2,4.5,crk),ln=exp(-v/.018)+.45*exp(-v2/.016);vec3 e=mix(vec3(.012,.070,.24),vec3(.05,.30,.85),dn)*(.55+.9*fb(q*.23+p.z*.3))+vec3(.50,.88,1.)*ln*(.25+.95*dn)+vec3(.35,.70,1.)*sq(dn)*.55;o=mix(o,e*(.94+.06*sin(uT*.6+q.x*.05)),ck);}`}
 oC=fin(o,1.);}`;
// the pieces of the moon: crust outside, crystal within, brightest where it broke thinnest
export const VSH = `in vec2 aU;in vec4 aA;in vec2 aL;out vec3 vP;out vec3 vN;out vec4 vE;out vec4 vL;void main(){vP=position;vN=normal;vE=vec4(aU,aA.x,aA.y*1.2);vL=vec4(aA.w,aL.x,aL.y*aL.y*2.,aA.z*aA.z*330.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const CRYSTAL = `
vec3 crystal(vec2 u,float dep,float fp,float size,out vec2 t){vec3 a=texture(xtT,u*.5).rgb;vec3 v=texture(vnT,u*.5).rgb;t=(a.rg-.5)*2.;float near=1.-smoothstep(.10,.55,fp);if(near>.01){vec3 b=texture(xtT,u*size/34.+.31).rgb;t+=(b.rg-.5)*1.3*near;a.b=mix(a.b,a.b*.72+b.b*.38,near);v.r=max(v.r,texture(vnT,u*size/40.).r*.7*near);}
 float d=dep*dep*.35+dep*.65,s=((a.b*.95)*(.35+1.1*v.g)+v.r*.26+.05)*(.25+1.9*d);return mix(vec3(.02,.17,.62),vec3(.62,.92,1.),smoothstep(.02,.85,s))*s*1.75;}
`;
export const shard = BUMP + CRUST + CRYSTAL + `in vec4 vL;void main(){vec3 p=vP,n=normalize(vN);float dist=length(cam-p),fp=dist*.0016,size=max(vL.w,2.);vec2 u=vE.xy,um=u*size;float k=smoothstep(.36,.64,vE.z+.30*(fb(um*.6)-.5));vec3 o=vec3(0.);
 if(k<1.){vec2 t;vec3 c=crust(um,fp,t);vec3 m=bend(n,p,u,t);o+=(lit(c,max(0.,dot(m,key)),vL.xyz)+c*(AMB*(1.05+.55*m.z)+vec3(.03,.05,.08)*(1.-m.z))*(.35+.65*vL.y))*(1.-k);}
 if(k>0.){vec2 t;vec3 e=crystal(u,vE.w,fp,size,t);vec3 m=bend(n,p,u,t*1.1),v=normalize(cam-p);float f=pow(1.-max(0.,dot(m,v)),4.),s=pow(max(0.,dot(m,normalize(v+key))),46.);e*=.80+.20*sin(uT*.35+u.x*2.+u.y)*.4;o+=k*(e+lit(vec3(.22,.38,.56),max(0.,dot(m,key)),vL.xyz)*.9+KEYC*s*vL.x*.9+f*vec3(.06,.12,.22)*vL.y);}
 oC=fin(o,1.);}`;
// still water: what stands over it in the mirror. Far things come from a picture taken once from the water (env); the big piece of
// this hole is found where it really is (mir)
export const water = SKY + CRYSTAL + `uniform samplerCube env;uniform float envOn;uniform vec3 mO,mA,mB,mN;uniform vec4 mR;uniform sampler2D mE;
void main(){vec3 p=vP,d=normalize(p-cam);float dist=length(p-cam),fp=dist*.0016;vec2 q=p.xy;float a1=1.-smoothstep(.05,.5,fp),a2=1.-smoothstep(.6,5.,fp);vec3 n=vec3(0.,0.,1.);n.xy+=(vec2(fb(q*.35+uT*.05),fb(q*.35+vec2(31.,-uT*.04)))-.5)*.030*a2+(vec2(vn(q*2.1+uT*.2),vn(q*2.1+vec2(17.,uT*.17)))-.5)*.018*a1;n=normalize(n);vec3 r=reflect(d,n);r.z=max(r.z,.004);r=normalize(r);
 vec3 c;if(envOn>.5){c=texture(env,r).rgb;}else c=tone(skyc(r,0.));
 if(mR.x>1.){vec3 o=p-mO;float b=dot(o,r),k=dot(o,o);for(int i=0;i<2;i++){float R=i==0?mR.x-mR.y:mR.x,h=b*b-k+R*R;if(h<0.)continue;h=sqrt(h);bool got=false;for(int j=0;j<2;j++){float t=j==0?-b-h:-b+h;if(t<.5)continue;vec3 w=o+r*t;float e=dot(w,mN);if(e<0.)continue;vec2 u=mR.x*vec2(atan(dot(w,mA),e),atan(dot(w,mB),e));float l=length(u),ed=texture(mE,vec2(atan(u.y,u.x)/6.2831853,.5)).r;if(l>ed)continue;vec2 uv=u/mR.z,tt;vec3 e3=i==0?crystal(uv,clamp(.34+.62*smoothstep(.45,1.,l/ed),0.,1.),1.,mR.z,tt):lit(vec3(.42,.43,.46),max(0.,dot(w/R,key)),vec3(.8,.8,0.));c=tone(haze(e3,mO+w));got=true;break;}if(got)break;}}
 float f=.03+.97*pow(1.-clamp(-dot(d,n),0.,1.),5.);f=mix(f,1.,.62);vec3 b=vec3(.020,.045,.085);oC=vec4(mix(b,c,clamp(f*1.05,0.,1.)),1.);oC.rgb=mix(tone(FOGC*1.15),oC.rgb,exp(-max(0.,dist-900.)/9000.));}`;
// things drawn many times. aP place and turn, aQ height, width, lean; aR the light on it high up and low down, the sky, the glow
export const VPINE = `in vec2 aU;out vec2 vU;in vec4 aP;in vec4 aQ;in vec4 aR;out vec3 vP;out vec3 vN;out vec4 vE;out vec4 vL;void main(){vU=aU;float c=cos(aP.w),s=sin(aP.w);vec3 q=position*vec3(aQ.x,aQ.x,aQ.x);q=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z);q.xy+=aQ.zw*q.z;vP=q+aP.xyz;vN=vec3(normal.x*c-normal.y*s,normal.x*s+normal.y*c,normal.z);vE=vec4(position,aP.w);vL=vec4(mix(aR.y,aR.x,smoothstep(.25,.6,position.z)),aR.z,aR.w*aR.w*2.,length(position.xy));gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
// spruces: near, boughs hung with scanned twigs; far, a picture of the same tree from the nearest of eight sides (or from above), turned to
// the eye. Both pictures hold which way the needles face (rg), how light they are with the shade among the boughs in it (b), and alpha
const NEEDLE = `vec3 needle(float v,float id){return mix(mix(vec3(.027,.052,.038),vec3(.046,.070,.036),fract(id*1.7)),vec3(.040,.056,.050),.6*fract(id*5.3))*(.82+.36*fract(id*9.1))*(.02+1.15*v+3.2*v*v);}
// the moon behind a tree lights the thin ends of its boughs
float rim(vec3 m,vec3 v,float e){return max(0.,-dot(v,key)+.25)*e*e*(.35+.65*max(0.,dot(m,normalize(key-v*dot(v,key)))));}
float cover(sampler2D T,vec2 uv,float a){vec2 s=vec2(textureSize(T,0)),x=dFdx(uv)*s,y=dFdy(uv)*s;return a*(1.+max(0.,.5*log2(max(dot(x,x),dot(y,y))))*.28);}
`;
export const pine = BUMP + NEEDLE + `uniform sampler2D boT;in vec2 vU;in vec4 vL;void main(){vec4 t=texture(boT,vU);if(cover(boT,vU,t.a)<.45)discard;vec3 p=vP,n=normalize(vN),f=normalize(cross(dFdx(p),dFdy(p)));if(dot(f,cam-p)<0.)f=-f;vec3 m=normalize(bend(normalize(f*.45+n*.8),p,vU,(t.rg*2.-1.)*vec2(1.,-1.)*.9));float R=.2*pow(max(0.,1.-vE.z),.75)+.012,o=clamp(vL.w/R,0.,1.);o=.30+.70*o*o;
 float nl=max(0.,dot(m,key))*.95+.08*max(0.,dot(n,key)+.4)+rim(n,normalize(cam-p),smoothstep(.45,1.,vL.w/R))*.9;oC=fin(lit(needle(t.b,vE.w),nl*o,vec3(vL.x,max(vL.y,.5)*o*(.75+.35*m.z),vL.z)),1.);}`;
export const VCARD = `uniform vec3 cam;in vec2 aU;in vec4 aP;in vec4 aQ;in vec4 aR;out vec3 vP;out vec3 vN;out vec4 vE;out vec4 vL;out vec3 vR;out vec3 vF;void main(){vP=vec3(0.);vN=vec3(0.,0.,1.);vE=vec4(0.);vL=vec4(0.);vR=vF=vN;if(aU.x>5.){gl_Position=vec4(2.,2.,2.,1.);return;}
 float H=aQ.x;vec3 mid=aP.xyz+vec3(aQ.zw*.45*H,.45*H),e=cam-mid;float r=max(length(e.xy),.01),el=atan(e.z,r),k=mod(floor(position.y*0.+aP.w*61.),3.);vec3 f=vec3(e.xy/r,0.),R=vec3(-f.y,f.x,0.),U=vec3(0.,0.,1.);
 if(el>1.0){float c=cos(aP.w),s=sin(aP.w);vec2 q=aU*vec2(1.,2.)-vec2(0.,1.);q*=.21*H;vP=aP.xyz+vec3(aQ.zw*.35*H,.35*H)+vec3(q.x*c-q.y*s,q.x*s+q.y*c,0.);vR=vec3(c,s,0.);vF=vec3(0.,0.,1.);vE=vec4((k+.5+aU.x*.498)/8.,(1536.+256.*(1.-aU.y*.996-.002))/1792.,.5,aP.w);}
 else{float a=atan(f.y,f.x)-aP.w,v=mod(floor(a/.7853982+.5),8.),t=max(0.,el-.2)*.55;vec3 u2=normalize(U*cos(t)-f*sin(t)),b=aP.xyz+vec3(aQ.zw,0.)*H*aU.y;vP=b+R*aU.x*.25*H+U*-.01*H+u2*aU.y*H;vR=R;vF=f;vE=vec4((v+.5+aU.x*.498)/8.,(k*512.+512.*(1.-aU.y*.996-.002))/1792.,aU.y,aP.w);}
 vL=vec4(mix(aR.y,aR.x,smoothstep(.25,.6,vE.z)),aR.z,aR.w*aR.w*2.,el>1.0?1.:0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const card = NEEDLE + `uniform sampler2D trT;in vec4 vL;in vec3 vR;in vec3 vF;void main(){vec4 t=texture(trT,vE.xy);if(cover(trT,vE.xy,t.a)<.45)discard;vec2 q=t.rg*2.-1.;vec3 U=vL.w>.5?cross(vF,vR):vec3(0.,0.,1.),m=normalize(vR*q.x+U*q.y+vF*sqrt(max(.04,1.-dot(q,q))));
 float nl=max(0.,dot(m,key))*.95+.04+rim(m,vF,smoothstep(.55,.98,length(q)))*.9;oC=fin(lit(needle(t.b,vE.w),nl,vec3(vL.x,max(vL.y,.5)*(.55+.45*m.z)*(.22+1.5*t.b),vL.z)),1.);}`;
export const bark = `in vec2 vU;in vec4 vL;void main(){vec3 p=vP;oC=fin(lit(vec3(.092,.078,.070)*(.6+.8*vn(vec2(vE.x*900.+vE.y*700.,p.z*2.)))*mix(1.,.35,smoothstep(.05,.18,vE.z)*vU.x),max(0.,dot(normalize(vN),key)),vL.xyz),1.);}`;
export const VLUMP = `in vec4 aP;in vec4 aQ;in vec4 aR;out vec3 vP;out vec3 vN;out vec4 vE;out vec4 vL;void main(){float c=cos(aP.w),s=sin(aP.w);vec3 q=position*vec3(aQ.x,aQ.x,aQ.y);vP=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z)+aP.xyz;vN=normal;vE=vec4(position,aP.w);vL=vec4(aR.x,aR.z,aR.w*aR.w*2.,aQ.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const stone = `in vec4 vL;void main(){vec3 p=vP,n=normalize(cross(dFdx(p),dFdy(p)));if(dot(n,cam-p)<0.)n=-n;{vec2 h=abs(n.xy);vec3 t=texture(slT,n.z>.7?p.xy/3.3:vec2(h.x>h.y?p.y:p.x,-p.z)/3.3).rgb;n=normalize(n+vec3((t.rg-.5)*.8,(t.g-.5)*.6));}float a=fb(p.xy*.5+p.z*.4),b=texture(slT,n.z>.7?p.xy/3.3:vec2(abs(n.x)>abs(n.y)?p.y:p.x,-p.z)/3.3).b;vec3 c=mix(vec3(.082,.077,.075),vec3(.215,.200,.180),smoothstep(.3,.68,a))*(.5+b);c=mix(c,vec3(.24,.26,.20),smoothstep(.60,.72,fb(p.xy*1.3+3.))*.6*max(0.,n.z));oC=fin(lit(c,max(0.,dot(n,key)),vec3(vL.x,vL.y*(.45+.55*clamp(vE.z*2.+.4,0.,1.)),vL.z)),1.);}`;
export const chip = `in vec4 vL;void main(){vec3 p=vP,n=normalize(cross(dFdx(p),dFdy(p)));if(dot(n,cam-p)<0.)n=-n;bool g=vE.x+.4*vE.y>.22;vec3 c=lit(vec3(.44,.45,.49)*(.7+.5*vn(p.xy*2.+p.z)),max(0.,dot(n,key)),vL.xyz);if(g)c=mix(vec3(.03,.20,.65),vec3(.55,.85,1.),.35+.5*vn(p.xy*1.3+p.z*2.))*.75;oC=fin(c,1.);}`;
// clumps of heather and grass round the eye: a square of them that moves with it, standing on the ground's own map, heather where the
// ground is purple, none on what is mown; lower close to, so they don't stand in front of the ball
export const VTUFT = MAP + `uniform sampler2D uN;uniform vec3 cam,bl;uniform float uT;uniform vec2 tq;in vec3 aB;in float aI;out vec3 vP;out vec3 vN;out vec4 vE;out vec4 vL;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture(uN,(i+f+.5)/256.).r;}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.29+vn(p*4.3+3.)*.16;}
void main(){vec2 e=vec2(mod(aI,tq.x),floor(aI/tq.x)),g=(floor(cam.xy/tq.y-tq.x*.5)+e);vec2 q=(g+vec2(h1(g),h1(g+7.3)))*tq.y;float r=length(q-cam.xy),R=tq.x*tq.y*.5;vec2 s=uvK(q);vP=vec3(0.);vN=vec3(0.,0.,1.);vE=vec4(0.);vL=vec4(0.);gl_Position=vec4(2.,2.,2.,1.);
 if(s.x<.004||s.y<.004||s.x>.996||s.y>.996||r>R)return;vec4 G=texture(uG,s);vec3 m=(texture(uM,uvM(q)).rgb-.5)*24.,k=texture(uK,s).rgb;float cl=max(max(m.r+1.7,m.g+3.6),max(m.b+.9,(k.b-.5)*12.+.8));if(cl>0.||k.g>.3||(k.r-.5)*32.>-1.5||length(G.xy)>.62)return;
 float hv=smoothstep(.40,.60,fb(q*.013)*.42+fb(q*.10)*.30+.14),hz=h1(g+1.1)<.10+.80*hv?1.:0.;if(h1(g+8.8)>.34+.58*hz*hv+.1*hz)return;
 float sz=(.62+.7*h1(g+4.))*smoothstep(R,R*.68,r)*smoothstep(0.,1.2,-cl)*mix(.55,1.,smoothstep(2.5,6.5,r)),a=h1(g+2.)*6.28;if(abs(bl.z-G.z)<1.){vec2 w=cam.xy-bl.xy,o=q-bl.xy;sz*=mix(.12,1.,smoothstep(.35,1.5,length(o-w*clamp(dot(o,w)/max(dot(w,w),.01),0.,1.))));}float ca=cos(a),sa=sin(a);bool cap=aB.z>.3&&aB.z<.9;if(cap&&hz<.5)return;vec3 b=vec3(aB.x*ca-aB.y*sa,aB.x*sa+aB.y*ca,aB.z)*sz*(hz>.5?vec3(.74,.74,.36):vec3(.56,.56,.44));b.x+=.045*aB.z*aB.z*sin(uT*1.4+q.x*.4+q.y*.3)*(1.-.6*hz);
 vP=vec3(q,G.z-.03)+b;vN=normalize(vec3(b.xy*1.2,.55));vE=vec4((floor(h1(g+5.)*4.)+clamp(cap?aB.x+.5:length(aB.xy)*sign(aB.x+aB.y*.01)+.5,.01,.99))*.25,(1.-(cap?.50+aB.y*.85:aB.z*.985))*.5+.5*hz,h1(g+6.),aB.z);vL=lightAt(q);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const tuft = `uniform sampler2D cpT;in vec4 vL;void main(){vec4 t=texture(cpT,vE.xy);if(t.a<.38)discard;vec3 c=pow(t.rgb,vec3(2.2));bool hz=vE.y>.5;c=hz?c*mix(vec3(.90,.94,1.10),vec3(.72,.90,.86),vE.z)*.92:mix(c,vec3(dot(c,vec3(.33)))*vec3(.92,1.05,.85),.62)*.92;oC=fin(lit(c*(vE.y>.5?.50+.55*vE.w:.32+.78*vE.w)*(.8+.4*vE.z),max(0.,dot(normalize(vN),key))*.75+.22,vL.xyz),1.);}`;
export const thing = `in vec4 vL;void main(){vec3 p=vP,n=normalize(vN);if(dot(n,cam-p)<0.)n=-n;vec3 c=vE.rgb*(.7+.6*fb(vec2((p.x+p.y)*1.1,p.z*2.2)))*(1.-.35*smoothstep(.44,.5,abs(fract(p.z/.62)-.5))*vE.a);oC=fin(lit(c,max(0.,dot(n,key)),vL.xyz),1.);}`;
export const VTH = `in vec4 aC;in vec3 aL;out vec3 vP;out vec3 vN;out vec4 vE;out vec4 vL;void main(){vP=position;vN=normal;vE=aC;vL=vec4(aL,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const dome = SKY + `void main(){vec3 d=normalize(vN);d.z=max(d.z,.0);d=normalize(d);oC=vec4(tone(skyc(d,1.)),1.);}`;
