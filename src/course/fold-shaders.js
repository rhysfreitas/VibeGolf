// Cloudrest's shaders, land first (drawn by fold-world.js; global THREE). Everything is lit here, not by Three's lights: the sun
// from one map worked out ahead of time (uS: how high the shade reaches over each metre), every other light from another (uF), the
// mist from its own formula (fog). Every fragment comes out finished (tone mapped, sRGB). Land axes: Z up. The formulas are the
// still renderer's (tools/cloudrest/fold/rt.c), so a change of colour goes in both.
export const LIB = low => `precision highp float;precision highp int;precision highp usampler2D;
uniform float uT;uniform sampler2D uN,uF,gr,td,sky,mA,mH,wet;uniform highp sampler2D uS,uG,uH;uniform usampler2D uK;uniform vec4 mapo,mHb;uniform vec3 sun,cam;
const vec3 SUNC=vec3(6.5,5.15,3.55);
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(uN,(i+f+.5)/256.,0.).r;}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.29+vn(p*4.3+3.)*.16;}
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
float gA(vec2 p){return pow(texture(gr,p).b,2.2)*1.5;}float gB(vec2 p){return pow(texture(gr,p).g,2.2)*1.5;}float gD(vec2 p){return pow(texture(gr,p).r,2.2)*1.5;}
float turf(vec2 p){return pow(texture(td,p).g,2.2);}float moss(vec2 p){return pow(texture(td,p).b,2.2)*1.5;}float gravel(vec2 p){return pow(texture(td,p).r,2.2)*1.5;}
bool inmap(vec2 p,float m){return p.x>mapo.x+m&&p.y>mapo.y+m&&p.x<mapo.x+mapo.z-m&&p.y<mapo.y+mapo.w-m;}
// on the ground, how much of the sun gets past everything (b); more than a metre or two over it (a: the ground's height), over the shade of the land and the walls (r)
float lit1(vec4 h,float z){return mix(h.b,smoothstep(h.r-.35,h.r+.45,z),smoothstep(.9,2.6,z-h.a));}
float shade(vec3 p,vec3 n){vec2 g=p.xy+n.xy*1.1-mapo.xy;if(g.x<0.||g.y<0.||g.x>mapo.z-2.||g.y>mapo.w-2.)return 1.;float z=p.z+n.z*.3+.12;ivec2 i=ivec2(g);vec2 f=smoothstep(0.,1.,fract(g));
 return mix(mix(lit1(texelFetch(uS,i,0),z),lit1(texelFetch(uS,i+ivec2(1,0),0),z),f.x),mix(lit1(texelFetch(uS,i+ivec2(0,1),0),z),lit1(texelFetch(uS,i+ivec2(1,1),0),z),f.x),f.y);}
vec3 amb0(vec3 n){return mix(vec3(.74,.74,.60),vec3(1.05,1.18,1.36),.5+.5*n.z);}
vec3 fill(vec2 p,vec3 n){vec2 q=(p-mapo.xy+1.)/mapo.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return amb0(n)*.8;vec3 c=textureLod(uF,q,0.).rgb*1.6;return c*c;}
vec3 hzc(vec3 d){float g=pow(max(0.,.5+.5*dot(normalize(d.xy+1e-4),normalize(sun.xy))),2.5);return mix(vec3(.92,1.06,1.16),vec3(2.15,1.80,1.30),g);}
vec3 skyc(vec3 d){float u=fract(atan(d.x,d.y)/6.2831853),w=min(acos(clamp(d.z,-1.,1.))/3.14159265*2.,.998);vec3 c=lin(textureLod(sky,vec2(u,1.-w),0.).rgb)*4.;return mix(c,hzc(d),exp(-max(0.,d.z)*9.)*.85);}
// the mist: thick just over the cloud, a thin haze everywhere, and banks that hang between the folds further out
float slab(float a,float b,float L,float H){float x=exp(-max(0.,a)/H),y=exp(-max(0.,b)/H),e=b-a;return abs(e)<.01?L*x:L*H*(x-y)/e;}
float bank(vec3 p){float o=max(abs(p.x),abs(p.y)),far=smoothstep(640.,1500.,o);if(p.z>190.)return 0.;float q=(p.z-(20.+50.*${low ? 'vn' : 'fb'}(p.xy*.0011+vec2(3.,uT*.0006))))/(24.+26.*far);return exp(-q*q)*smoothstep(.42,.66,${low ? 'vn' : 'fb'}(vec2(p.x*.0040+1.7+uT*.0011,p.y*.0040+p.z*.010)))*(.0100*far+.00045);}
vec3 fog(vec3 c,vec3 p){vec3 d=p-cam;float L=max(length(d),.01);d/=L;float T=min(L,5200.);vec3 e=cam+d*T;float od=.050*slab(cam.z+20.,e.z+20.,T,5.2)+.00036*slab(cam.z,e.z,T,420.);
 float a=0.;for(int i=0;i<${low ? 3 : 5};i++){float b=(float(i)+1.)/${low ? '3.' : '5.'};b*=b;od+=bank(cam+d*T*(a+b)*.5)*T*(b-a);a=b;}
 float cs=dot(d,sun);vec3 S=mix(vec3(.70,.80,.90),vec3(.90,.88,.82),max(0.,.5+.5*cs))+SUNC*(.055+.22*pow(max(0.,.5+.5*cs),6.))*.82;return mix(S,c,exp(-od));}
`;
export const FIN = `in vec3 vP;in vec3 vN;in vec4 vE;out vec4 oC;
vec3 tone(vec3 x){x*=.29;x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);x=pow(x,vec3(1./2.2));float g=dot(x,vec3(.3,.6,.1));return clamp(g+(x-g)*1.14,0.,1.);}
vec4 fin(vec3 c,float a){if(isnan(c.r+c.g+c.b))c=vec3(.6);return vec4(tone(fog(min(c,vec3(9.)),vP)),a);}
`;
export const V0 = `out vec3 vP;out vec3 vN;out vec4 vE;void main(){vP=position;vN=normal;vE=vec4(0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const VN = `in vec4 aN;out vec3 vP;out vec3 vN;out vec4 vE;void main(){vP=position;vN=vec3(aN.xy,sqrt(max(.01,1.-dot(aN.xy,aN.xy))));vE=vec4(aN.w,aN.z,0.,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const STONE = `
// beds stood on edge. A face along the bed is one worn sheet; a face across it (the river's gates, the ends) shows every layer
vec3 stone(vec3 p,vec3 n,float fp,out vec3 bn){float ax=abs(n.x),ay=abs(n.y),w=smoothstep(.30,.62,1.-n.z);float ac=smoothstep(.35,.75,ay/(ax+ay+1e-4));
 float u1=p.y,u2=p.x;float A=mix(gA(vec2(u1,p.z+40.)/24.),gA(vec2(u2,p.z+40.)/24.),ac),B=mix(gB(vec2(u1+3.,p.z*.8+11.)/9.),gB(vec2(u2+3.,p.z*.8+11.)/9.),ac),C=gB(p.xy/7.),D=mix(gD(vec2(u1,p.z)/2.9),gD(vec2(u2,p.z)/2.9),ac);
 float g=A*.55+B*.45,wn=1.-smoothstep(.05,.4,fp);vec3 c=mix(vec3(.300,.285,.250),vec3(.440,.395,.315),smoothstep(.35,.66,fb(vec2(u1*.017+u2*.02,p.z*.02))))*(.34+1.55*g);c*=mix(1.,.70+.62*D,wn);
 float q=p.x+4.4*(fb(vec2(p.y*.03,p.z*.022))-.5)+.03*p.z;float b=floor(q/2.7),h=h1(vec2(b,5.)),h2=h1(vec2(b,9.)),t=fract(q/2.7);vec3 bed=mix(vec3(.60,.60,.62),vec3(1.25,1.13,.93),h);bed=mix(bed,vec3(1.18,.80,.52),smoothstep(.76,.88,h2)*.8);bed*=1.-.55*smoothstep(.13,0.,t)*(1.-smoothstep(.8,3.,fp));c=mix(c,c*bed,ac*w*.92*(1.-smoothstep(1.2,5.,fp)*.6));
 float fl=fb(vec2(u1*.16+u2*.05,p.z*.012)),ck=smoothstep(.035,0.,abs(fb(vec2(u1*.075+7.,p.z*.028))-.5));c*=mix(1.,(.70+.60*fl)*(1.-.50*ck),(1.-ac)*w);float st=smoothstep(.55,.80,fb(vec2((u1+u2)*.22,p.z*.018+3.)));c=mix(c,c*.5,st*.7*w);
 float ms=fb(vec2((u1+u2)*.045+2.,p.z*.034))*.55+fb(vec2((u1+u2)*.19,p.z*.13+4.))*.30+.25*C;float mo=smoothstep(.46,.60,ms+.62*(n.z-.10)-.05*ac);vec3 mc=mix(vec3(.070,.108,.030),vec3(.150,.185,.055),fb(vec2(p.x*.3+p.y*.2,p.z*.3)))*(.45+1.35*moss(vec2(u1+u2,p.z)/3.1));c=mix(c,mc,mo*.93);
 vec3 top=vec3(.33,.31,.27)*(.4+1.5*C);c=mix(mix(top,mc,smoothstep(.40,.55,fb(p.xy*.17))),c,w);
 bn=vec3((g-.4)*1.5*w*(1.-mo*.4)+(fl-.5)*.9*(1.-ac)*w,(D-.4)*.5*w,mo*(vn(vec2(p.x*1.7+p.y,p.z*1.7))-.5));return c;}
`;
// still water in the fields and the river: the sky, the walls and the trees' hillside stand in it
const WATER = low => `
void water(vec3 p,float ed){vec3 d=normalize(p-cam);float dist=length(p-cam),fp=dist*.0016;bool riv=p.z<.6;float a1=1.-smoothstep(.06,.5,fp),a2=1.-smoothstep(.5,3.,fp);vec3 n=vec3(0.,0.,1.);
 if(riv){vec2 q=vec2(p.x-uT*2.2,p.y);float a=fb(q*vec2(.16,.5));n.x-=(fb((q+vec2(.31,0.))*vec2(.16,.5))-a)*a2;n.y-=(fb((q+vec2(0.,.1))*vec2(.16,.5))-a)*1.5*a2;if(a1>0.){a=fb(q*vec2(.9,1.9));n.x-=(fb((q+vec2(.11,0.))*vec2(.9,1.9))-a)*.45*a1;n.y-=(fb((q+vec2(0.,.05))*vec2(.9,1.9))-a)*.6*a1;}}
 else{vec2 q=p.xy+vec2(uT*.05,0.);float a=fb(q*.5);n.x-=(fb(q*.5+vec2(.1,0.))-a)*.06*a2;n.y-=(fb(q*.5+vec2(0.,.1))-a)*.06*a2;}
 if(riv)n.xy*=.5;n=normalize(n);vec3 r=reflect(d,n);r.z=max(r.z,.01);r=normalize(r);vec3 h;float hit=0.,t=2.,g=0.;for(int i=0;i<${low ? 20 : 44};i++){h=p+r*t;vec2 e=(h.xy-mapo.xy)/2.;if(e.x<0.||e.y<0.||e.x>=mapo.z/2.||e.y>=mapo.w/2.||h.z>200.)break;g=texelFetch(uH,ivec2(e),0).r;if(g>h.z){hit=1.;break;}t=t*${low ? '1.24' : '1.10'}+.5;}
 vec3 rc=skyc(r);float sp=max(0.,dot(r,sun));rc+=SUNC*(pow(sp,600.)*6.+pow(sp,70.)*.25);
 if(hit>0.){vec2 e=(h.xy-mapo.xy+.5)/mapo.zw;vec3 m=texture(uG,e).xyz;m.z=sqrt(max(.01,1.-dot(m.xy,m.xy)));vec3 al=mix(vec3(.10,.14,.045),vec3(.26,.245,.20)*(.6+.8*fb(vec2(h.x+h.y,h.z*.2)*.2)),smoothstep(.75,.4,m.z)*.7);rc=al*(SUNC*max(0.,dot(m,sun))*shade(h+vec3(0.,0.,2.),m)+amb0(m)*.7);}
 float f=riv?.022+.978*pow(1.-clamp(-dot(d,n),0.,1.),5.):.20+.80*pow(1.-clamp(-dot(d,n),0.,1.),3.);float s=shade(p,vec3(0.,0.,1.));
 vec3 body=riv?mix(vec3(.105,.165,.125),vec3(.028,.125,.115),smoothstep(1.,6.,ed)):mix(vec3(.120,.140,.095),vec3(.085,.135,.130),smoothstep(1.,5.,ed));vec3 c=mix(body*1.7*(.45+.55*s),rc,f);
 if(riv){float x=p.x-uT*1.6;float ra=smoothstep(.56,.74,fb(vec2(p.x*.045+2.,p.y*.02))+.25*smoothstep(575.,612.,p.x)+.10*smoothstep(3.2,1.4,ed));float fo=ra*smoothstep(.42,.70,fb(vec2(x*.45,p.y*1.5))*.6+fb(vec2(x*1.7,p.y*4.))*.4)*(1.-.45*smoothstep(.1,.5,fp));fo=max(fo,smoothstep(590.,604.,p.x)*.85*smoothstep(.25,.6,fb(vec2(x*.35,p.y*2.2))));fo=max(fo,smoothstep(1.1,.2,ed)*smoothstep(.45,.6,fb(vec2(x*1.1,p.y*1.4)))*.6);c=mix(c,SUNC*.48*s+vec3(.62,.70,.78),fo*.88);}
 oC=fin(c,1.);}
`;
// the ground: hill grass, stone, tea, gravel, water, the cloud, and what is mown. The slope is read from a map, not the mesh
export const ground = (far, low) => STONE + (far ? '' : WATER(low)) + `void main(){vec3 p=vP;vec2 q=p.xy;float dist=length(cam-p);vec3 n;int k=0;float sv0=1.;
${far ? ` n=normalize(vN);if(inmap(q,9.))discard;if(vE.y>.5&&n.z>.86)k=9;sv0=k==9?max(vE.x,.8):vE.x;float fF=-30.,fG=-30.,fB=-30.;` : `
 vec2 gq=(q-mapo.xy+.5)/mapo.zw;n=texture(uG,gq).xyz;n.z=sqrt(max(.0004,1.-dot(n.xy,n.xy)));n=normalize(n);
 float wd=(texture(wet,gq).r-.5)*16.;ivec2 im=ivec2(mapo.zw)-1;if(wd>-.25){int kk=int(texelFetch(uK,clamp(ivec2(q-mapo.xy+.5),ivec2(0),im),0).r);if(wd>0.&&n.z>(q.x>585.?.72:.90)){water(p,wd);return;}}
 vec2 jt=.9*vec2(vn(q*1.3)-.5,vn(q*1.3+vec2(40.,0.))-.5);k=int(texelFetch(uK,clamp(ivec2(q+jt-mapo.xy+.5),ivec2(0),im),0).r);if(k==4)k=5;if((k==0||k==5)&&p.z<4.2&&n.z>.6)k=wd>-2.5-2.2*(fb(q*.33)-.5)-.25*(vn(q*2.1)-.5)?5:0;if(k==7||k==6)k=int(texelFetch(uK,clamp(ivec2(q-mapo.xy+.5),ivec2(0),im),0).r);
 vec2 hq=(q-mHb.xy+.25)/mHb.zw;vec3 mm=hq.x>.004&&hq.y>.004&&hq.x<.996&&hq.y<.996?texture(mH,hq).rgb:inmap(q,3.)?texture(mA,(q-mapo.xy+1.)/mapo.zw).rgb:vec3(0.);mm=(mm-.5)*24.;float fF=mm.r,fG=mm.g,fB=mm.b;
 if(fB>-1.4&&(k==0||k==7)&&q.y<-400.&&q.x>60.&&q.x<150.)k=7;
 if(k==9&&n.z<.80&&q.x<745.&&q.x>-790.&&abs(q.y-10.)<760.)k=1;`}
 float fp=dist*.0016/max(.25,abs(dot(n,normalize(cam-p))));
 if(k==9){vec3 m=normalize(vec3(n.xy*.6,1.));float a=fb(q*.03+uT*.006),w=smoothstep(-.5,1.,dot(m,sun))*(.86+.28*a);vec3 c=(SUNC*.80*w*(.30+.70*${far ? 'sv0' : 'shade(p+vec3(0.,0.,3.),vec3(0.,0.,1.))'})+vec3(.80,.90,1.04)*1.25)*vec3(.93,.94,.96);oC=fin(c,1.);return;}
 float sl=1.-n.z,n2=fb(q*.31);vec3 bn=vec3(0.),c;float tA=turf(q/1.7),tB=turf(q/.43+.2),tC=turf(q/9.1),nr=smoothstep(.05,.008,fp);
 // hill grass, ferns, dwarf bamboo
 vec3 g1=mix(vec3(.092,.150,.040),vec3(.190,.232,.074),smoothstep(.36,.66,fb(q*.045+vec2(5.,0.))));g1=mix(g1,vec3(.060,.098,.028),smoothstep(.50,.66,fb(q*.11+vec2(1.,8.)))*.75);g1*=(.36+1.25*tA)*(.72+.56*n2)*mix(1.,.55+tB*.9,nr);c=g1;bn=vec3((tA-.4)*.8,(n2-.5)*.9,0.);
 float s=k==1?smoothstep(.05,.18,sl+.1):smoothstep(.24,.40,sl+.14*(n2-.5));if(s>.01){vec3 b2,st=stone(p,n,fp,b2);c=mix(c,st,s);bn=mix(bn,vec3(b2.x*abs(n.y)+b2.z*.5,-b2.x*abs(n.x)+b2.z*.4,b2.y),s);}
${far ? '' : ` if(k==3){float rw=abs(fract((q.y*.93+q.x*.12+3.*fb(q*.02))/1.5)-.5)*2.;vec3 tea=mix(vec3(.040,.085,.022),vec3(.105,.175,.042),smoothstep(.35,.8,rw))*(.5+1.1*tB);c=mix(c,tea,smoothstep(.3,.15,sl));bn=vec3(0.,(rw-.5)*.5,0.);}
 if(k==5||k==8){float gg=gravel(q/(k==8?3.1:2.2));c=(k==8?vec3(.60,.565,.50):vec3(.30,.285,.25))*(.35+1.5*gg);bn=vec3((gg-.4)*.8,(gg-.4)*.5,0.);}
 float mx=max(max(fF,fG),fB);if(mx>-11.8){float bl=mix(1.,.30+tB*1.4,nr)*mix(1.,.62+tA*.76,smoothstep(.12,.02,fp))*(.86+.28*tC);
  vec3 rough=mix(vec3(.098,.165,.040),vec3(.185,.232,.068),smoothstep(.36,.64,fb(q*.13+vec2(5.,0.))))*(.40+1.2*tA)*(.8+.4*n2)*mix(1.,.55+tB*.9,nr);
  float mw=smoothstep(-.12,.12,sin((q.x*.86+q.y*.5)*.50671)),mw2=smoothstep(-.1,.1,sin((q.x*-.7+q.y*.72)*.50671));vec3 fair=mix(vec3(.105,.210,.040),vec3(.150,.268,.056),mw)*mix(.95,1.05,mw2)*bl*(.88+.24*n2);
  vec3 grn=mix(vec3(.150,.300,.072),vec3(.176,.338,.084),smoothstep(-.1,.1,sin(q.x*2.0944)))*(.93+.14*tA)*mix(1.,.62+tB*.76,nr);
  float hard=(k==1||k==5||k==8)?1.:0.;float tE=max(fF,fG)+mix(6.5,1.6,hard)+(hard>.5?1.4:4.5)*(fb(q*.33)-.5)*2.+.9*(vn(q*3.)-.5);float w=smoothstep(-.8,.8,tE)*(1.-smoothstep(.42,.62,sl));
  c=mix(c,rough,w);float aa=max((fwidth(q.x)+fwidth(q.y))*.6,.03),ste=1.-smoothstep(.36,.52,sl),cu=smoothstep(-aa,aa,fF)*ste;c=mix(c,fair,cu);c=mix(c,fair*1.13,smoothstep(-aa,aa,fG+2.8)*ste);float gg=smoothstep(-aa,aa,fG);c=mix(c,grn,gg);
  float bk=smoothstep(-aa,aa,fB),al=max(w,max(cu,bk));vec3 bs;bn*=1.-al;bn.xy+=(vec2(tB,tA)-.4)*.5*nr*al*(1.-gg*.7)*(1.-bk);
  if(k==7){float r1=1e9;for(int i=0;i<5;i++){vec3 R=i==0?vec3(80.,-441.,3.):i==1?vec3(81.,-468.,3.6):i==2?vec3(104.,-470.,2.6):i==3?vec3(128.,-469.,3.2):vec3(131.,-427.,2.6);r1=min(r1,length((q-R.xy)*vec2(1.,1.15))-R.z);}float ph=r1<4.2?r1:q.y+.5*sin(q.x*.22),a=sin(ph*10.134),f1=1.-smoothstep(.06,.22,fp);bs=vec3(.72,.70,.65)*(1.+.20*a*f1)*(.93+.1*tB);if(bk>.5)bn=r1<4.2?vec3(.35*a*f1,.35*a*f1,0.):vec3(0.,.5*a*f1,0.);}
  else if(k==8)bs=vec3(.62,.585,.52)*(.45+1.25*gravel(q/3.1));
  else{bs=mix(vec3(.73,.67,.545),vec3(.80,.75,.63),fb(q*.25))*(.90+.16*fb(q*1.9));float wa=q.x*.7+q.y*.7+2.*fb(q*vec2(.09,.06));bs*=1.+.07*sin(wa*15.708)*(1.-smoothstep(.04,.14,fp))*smoothstep(.2,.08,sl);}
  c=mix(c,vec3(.055,.070,.020),smoothstep(-.7,-.08,fB)*(1.-bk)*(k==7?0.:.7)*w);c=mix(c,bs,bk);if(k==7&&fB>-1.&&fB<=0.)c=vec3(.42,.41,.38)*(.7+.6*tB);}`}
 vec3 m=normalize(n+bn);float nl=max(0.,dot(m,sun)),sv=${far ? 'sv0' : 'shade(p,n)'};vec3 F=fill(q+n.xy*1.6,n);oC=fin(c*1.02*(F*(1.+.35*(m.z-n.z))+SUNC*nl*sv),1.);}`;
// the arch, halls, walls, bridges: colour, what it is made of and the light that isn't the sun's come with each corner
export const VR = `uniform float uT;in vec4 aC;in vec4 aL;out vec3 vP;out vec3 vN;out vec4 vE;out vec4 vL;void main(){vP=position;if(aC.w*255.>5.5&&aC.w*255.<6.5){float a=position.x*1.3+position.y*1.1;vP+=vec3(.10,.16,.10)*sin(uT*4.2+a)*vec3(sin(a*3.),cos(a*2.),1.);}vN=normal;vE=aC;vec3 l=aL.rgb*1.6;vL=vec4(l*l,aL.w);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const thing = STONE + `in vec4 vL;void main(){vec3 p=vP,n=normalize(vN);float dist=length(cam-p),fp=dist*.0016;vec3 al=vE.rgb*1.3;int k=int(vE.a*255.+.5);vec3 c=al,m=n;float tr=0.,gl=0.;
 if(k==8){oC=fin(al*6.,1.);return;}
 if(k==1){vec3 b2;c=stone(p,n,fp,b2)*al;m=normalize(n+vec3(b2.x*abs(n.y)*.8,-b2.x*abs(n.x)*.8,b2.y*.6));}
 else if(k==2){float u=n.x*n.x>n.y*n.y?p.y:p.x;c=al*(.88+.2*fb(vec2(u*.6,p.z*.6)))*(1.-.25*smoothstep(.55,.8,fb(vec2(u*.5,p.z*.07))));}
 else if(k==4)c=al*(.72+.5*vn(vec2((p.x+p.y)*.9,p.z*7.)));
 else if(k==5)gl=.35;else if(k==6)tr=.7;
 float nl=dot(m,sun);nl=nl>0.?nl:-nl*tr;float s=smoothstep(.08,.92,vL.w);vec3 o=c*(vL.rgb+SUNC*nl*s);if(gl>0.){vec3 r=reflect(normalize(p-cam),m);if(r.z>0.)o+=skyc(r)*c*gl*.5+c*SUNC*pow(max(0.,dot(r,sun)),40.)*1.5*s*gl;}oC=fin(o,1.);}`;
// plants, many times: aP place and turn, aQ sizes, kind, tone. Leaves are cards cut out of a picture
export const VLEAF = `in vec4 aP;in vec4 aQ;in float sh;out vec3 vP;out vec3 vN;out vec4 vE;void main(){float c=cos(aP.w),s=sin(aP.w);vec3 q=vec3(position.x,-position.z,position.y)*vec3(aQ.x*1.15,aQ.x*1.15,aQ.y),m=vec3(normal.x,-normal.z,normal.y);vP=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z)+aP.xyz;vN=normalize(vec3(m.x*c-m.y*s,m.x*s+m.y*c,m.z));vE=vec4(uv,sh,aQ.w*1.8);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const leaf = `uniform sampler2D leafT;void main(){vec4 t=texture(leafT,vE.xy);if(t.a<.42)discard;vec3 n=normalize(vN),p=vP,c=pow(t.rgb,vec3(2.2))*vE.w*LEAF;float w=dot(n,sun);w=w>0.?w:-w*.35;float s=shade(p+vec3(0.,0.,2.),vec3(0.,0.,1.));oC=fin(c*(fill(p.xy,vec3(0.,0.,1.))*(.30+.70*vE.z*vE.z)*(.75+.35*n.z)+SUNC*(w*.85+.12)*s*vE.z),1.);}`;
export const VBARK = `in vec4 aP;in vec4 aQ;out vec3 vP;out vec3 vN;out vec4 vE;void main(){float c=cos(aP.w),s=sin(aP.w);vec3 q=vec3(position.x,-position.z,position.y)*vec3(aQ.x*1.15,aQ.x*1.15,aQ.y),m=vec3(normal.x,-normal.z,normal.y);vP=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z)+aP.xyz;vN=vec3(m.x*c-m.y*s,m.x*s+m.y*c,m.z);vE=vec4(0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const bark = `void main(){vec3 p=vP;oC=fin(vec3(.17,.115,.08)*(.7+.6*vn(vec2((p.x+p.y)*6.,p.z*2.)))*(fill(p.xy,vec3(0.,0.,1.))*.6+SUNC*max(0.,dot(normalize(vN),sun))*shade(p,vN)*.8),1.);}`;
// a far pine: one card that turns to the eye, with the picture taken nearest to the height you see it from
export const VFAR = `uniform vec3 cam;in vec4 aP;in vec4 aQ;out vec3 vP;out vec3 vN;out vec4 vE;void main(){vec3 o=aP.xyz+vec3(0.,0.,.50*aQ.y),d=cam-o;float ds=length(d);d/=ds;vec3 r=normalize(vec3(-d.y,d.x,0.)),u=cross(d,r);float hs=.62*aQ.y,row=d.z<.30?0.:d.z<.72?1.:2.;vP=o+(r*position.x+u*position.y)*hs;vN=normalize(r*position.x*.6+u*position.y*.6+d*.55+vec3(0.,0.,.8));vE=vec4((mod(aQ.z*255.,3.)+.5+position.x*.497)/3.,(2.-row+.5+position.y*.497)/3.,.62+.38*(position.y*.5+.5),aQ.w*1.8);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
// falling water: a cloth hung from the brink. aS: metres across, metres down, how far across (0..1), how far down
export const VFALL = `in vec4 aS;out vec3 vP;out vec3 vN;out vec4 vE;void main(){vP=position;vN=vec3(0.,0.,1.);vE=aS;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const fall = `void main(){float y=vE.y-uT*9.,k=vE.w;float a=fb(vec2(vE.x*.55,y*.06)),b=fb(vec2(vE.x*1.9+3.,y*.11+a*2.)),c=fb(vec2(vE.x*5.5,y*.20+b));float s=.36*a+.36*b+.28*c;float ed=smoothstep(0.,.10,vE.z+(b-.5)*.22)*smoothstep(1.,.90,vE.z+(a-.5)*.22);float al=smoothstep(mix(.30,.44,k),mix(.50,.62,k),s)*ed*smoothstep(0.,.02,k+.01);if(al<.02)discard;vec3 col=vec3(.93,.96,1.)*(.66+.55*smoothstep(.36,.64,s));oC=fin(col*(SUNC*.36*mix(.45,1.,shade(vP+vec3(0.,0.,1.),vec3(0.,0.,1.)))+vec3(.80,.92,1.05)*.85),al*.94);}`;
// spray and drifts of cloud: soft puffs that turn to the eye. aP place, size; aQ seed, drift, how thick
export const VPUFF = `uniform vec3 cam;uniform float uT;in vec4 aP;in vec4 aQ;out vec3 vP;out vec3 vN;out vec4 vE;void main(){vec3 o=aP.xyz;o.x+=aQ.y*sin(uT*.014+aQ.x*40.)*24.;o.z+=(1.-step(.01,aQ.y))*aP.w*.25*sin(uT*.3+aQ.x*30.);vec3 d=cam-o;float ds=length(d);d/=ds;vec3 r=normalize(vec3(-d.y,d.x,0.)),u=cross(d,r);vP=o+(r*position.x*mix(1.,1.8,step(.01,aQ.y))+u*position.y)*aP.w;vN=vec3(0.,0.,1.);vE=vec4(position.xy,aQ.x,aQ.z*smoothstep(aP.w*.5,aP.w*2.2,ds));gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const puff = `void main(){float r=length(vE.xy),a=smoothstep(1.,.1,r+.7*(fb(vE.xy*1.6+vE.z*50.+uT*.03)-.5))*vE.w;if(a<.004)discard;oC=fin(SUNC*.42*mix(.4,1.,shade(vP,vec3(0.,0.,1.)))+vec3(.80,.90,1.04),a);}`;
export const dome = `void main(){vec3 d=normalize(vN);d.z=max(d.z,.0);d=normalize(d);float c=dot(d,sun);oC=vec4(tone(fog(skyc(d)+vec3(1.,.82,.55)*exp(-(1.-c)*900.)*6.,cam+d*5200.)),1.);}`;
