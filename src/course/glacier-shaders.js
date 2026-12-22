// Rimeholm Glacier's shaders (drawn by glacier-world.js; global THREE). Everything is lit here, not by Three's lights: the last
// of the sun from one map worked out ahead of time (uS: how high the shade reaches over each metre), every other light from
// another (uF: the sky, and the ice's own blue), the haze from distance (fin). Every fragment comes out finished (tone mapped,
// sRGB). Land axes: Z up. The formulas are the still-picture renderer's (tools/rimeholm/glacier/rt.c).
export const LIB = `precision highp float;precision highp int;precision highp usampler2D;
uniform float uT;uniform sampler2D uN,uSn,uF,uTop,gr,mA,mH,farT,uPk;uniform highp sampler2D uS,uG,uH;uniform usampler2D uK;uniform sampler2D uW;uniform vec4 mapo,mHb,farm;uniform vec3 sun,cam;
const vec3 SUNC=vec3(3.05,1.36,.62);
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture(uN,(i+f+.5)/256.).r;}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.29+vn(p*4.3+3.)*.16;}
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 grain(vec2 p){return pow(texture(gr,p).rgb,vec3(2.2));}   // r rock, g gravel, b turf
bool inmap(vec2 p,float m){return p.x>mapo.x+m&&p.y>mapo.y+m&&p.x<mapo.x+mapo.z-m&&p.y<mapo.y+mapo.w-m;}
float lit1(vec4 h,float z){return smoothstep(h.r-.45,h.r+.55,z)*min(1.,smoothstep(h.b-.5,h.b+.4,z)+smoothstep(h.a+.5,h.a-.5,z));}
// four spots looked up on their own and then blended, so a shadow's edge is soft and not a row of 1 m teeth
float shade(vec3 p,vec3 n){vec2 g=p.xy+n.xy*1.1-mapo.xy;if(g.x<0.||g.y<0.||g.x>mapo.z-2.||g.y>mapo.w-2.)return 1.;float z=p.z+n.z*.3+.12;ivec2 i=ivec2(g);vec2 f=smoothstep(0.,1.,fract(g));
 return mix(mix(lit1(texelFetch(uS,i,0),z),lit1(texelFetch(uS,i+ivec2(1,0),0),z),f.x),mix(lit1(texelFetch(uS,i+ivec2(0,1),0),z),lit1(texelFetch(uS,i+ivec2(1,1),0),z),f.x),f.y);}
vec3 fill(vec2 p,vec3 n){vec2 q=(p-mapo.xy+1.)/mapo.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return mix(vec3(.24,.24,.33),vec3(.25,.30,.46),.5+.5*n.z);vec3 c=textureLod(uF,q,0.).rgb*1.2;return c*c;}
// the sky: the glow where the sun is going down, a pink band opposite, deep blue overhead
vec3 skyb(vec3 d){float e=max(d.z,0.);vec2 dh=normalize(d.xy+1e-5),sh=normalize(sun.xy);float s=.5+.5*dot(dh,sh),w=s*s*s*s;
 vec3 r=mix(mix(vec3(.30,.30,.50),vec3(1.9,.78,.26),w),mix(vec3(.17,.21,.44),vec3(.80,.42,.42),s*s*s),smoothstep(0.,.13,e));r=mix(r,vec3(.060,.095,.235),smoothstep(.06,.62,e));
 float k=(e-.10)/.065;r+=vec3(.42,.17,.24)*(1.-s)*.55*exp(-k*k);float an=dot(d,sun);return r+vec3(3.4,1.45,.38)*(exp(-(1.-an)*46.)*.75+exp(-(1.-an)*700.)*1.6);}
// with the high cloud, the aurora and the stars
vec3 skyc(vec3 d,float star){float e=max(d.z,0.);vec3 r=skyb(d);float c=dot(normalize(d.xy+1e-5),normalize(sun.xy)),s=.5+.5*c,w=s*s*s*s;
 {float cu=fb(vec2(d.x/(e+.10)*.8+3.,d.y/(e+.10)*.33+8.+uT*.002));r=mix(r,mix(vec3(.22,.20,.33),vec3(1.7,.66,.38),w),smoothstep(.52,.75,cu)*smoothstep(.015,.07,e)*(1.-smoothstep(.16,.42,e))*.45);}
 float n=smoothstep(.62,-.25,c);if(e>.05&&n>0.){float px=d.x/(e+.22),py=d.y/(e+.22);vec3 au=vec3(0.);for(int i=0;i<2;i++){float k=float(i),q=py*(.50+.2*k)+k*.9+.9*(vn(vec2(px*.34+k*5.+2.3+uT*.010,.7+k*3.))-.5)+.28*(vn(vec2(px*1.15+k*3.-uT*.022,4.1))-.5)+.16*px,f=q-floor(q)-.5;
   float ed=f>0.?exp(-f*6.5):exp(f*46.),ry=.55+.75*vn(vec2(px*7.+k*9.+py*.8+uT*.05,3.1+k))*vn(vec2(px*2.1+k-uT*.03,7.7));au+=mix(vec3(.10,1.0,.48),vec3(.52,.22,.85),smoothstep(0.,.36,f))*ed*ry*(i==1?.55:.95);}r+=au*n*smoothstep(.06,.24,e)*.72;}
 if(star>0.&&e>.12){vec2 a=vec2(atan(d.y,d.x),asin(min(e,1.)))*170.,i=floor(a),f=a-i-.5;float h=h1(i+vec2(900.,0.));if(h>.986)r+=vec3(.9,.95,1.1)*exp(-dot(f,f)*34.)*smoothstep(.12,.5,e)*(h-.986)*70.*(1.-w);}
 return r;}
`;
export const FIN = `in vec3 vP;in vec3 vN;in vec4 vE;out vec4 oC;
vec3 tone(vec3 x){x*=.82;x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);x=pow(x,vec3(1./2.2));float g=dot(x,vec3(.3,.6,.1));return clamp(g+(x-g)*1.12,0.,1.);}
vec4 fin(vec3 c,float a){if(isnan(c.r+c.g+c.b))c=vec3(.5);vec3 d=vP-cam;float L=max(length(d),.01);d/=L;float f=1.-exp(-L/5200.*exp(-max(0.,cam.z+d.z*L*.5-60.)/500.));return vec4(tone(mix(c,skyb(vec3(d.xy,.045))*.88,f*.93)),a);}
`;
export const V0 = `out vec3 vP;out vec3 vN;out vec4 vE;void main(){vP=position;vN=normal;vE=vec4(0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const STUFF = `
vec3 rockc(vec3 p,vec3 n,float fp,out vec3 bn){float al=abs(n.x)>abs(n.y)?p.y:p.x;float w=smoothstep(.35,.65,1.-n.z);float A=grain(vec2(al,p.z)/14.).r,B=grain(vec2(al+5.,p.z+3.)/4.1).r,C=grain(p.xy/6.).g;float fz=smoothstep(.25,1.6,fp);A=mix(A,fb(vec2(al*.018,p.z*.05)+p.xy*.004)*.9,fz);B=mix(B,fb(vec2(al*.05,p.z*.012))*.9,fz);C=mix(C,.42,fz);float g=mix(C,A*.6+B*.4,w);vec3 c=mix(vec3(.17,.155,.150),vec3(.27,.215,.175),smoothstep(.4,.7,fb(vec2(al*.02+3.,p.z*.05))))*(.35+1.7*g);
 float jn=fract(p.z*.11+.4*fb(vec2(al*.05,p.z*.02)));c*=1.-.35*smoothstep(.12,0.,jn)*w*smoothstep(2.5,.6,fp);bn=vec3((A-.4)*1.3*w,(B-.4)*.6*w,0.);return c;}
// ice: lit from the top and going deep blue, bent bands, old ash lines, melt flutes; dp metres below the top
vec3 icec(vec3 p,vec3 n,float dp,float fp,float w,vec3 snow,out vec3 bn,out vec3 em){float al=abs(n.x)>abs(n.y)?p.y:p.x;float t=smoothstep(-1.,38.,dp);vec3 c=mix(vec3(.66,.82,.90),vec3(.16,.43,.66),pow(t,.6));c=mix(c,vec3(.07,.22,.42),smoothstep(26.,60.,dp));bn=vec3(0.);em=vec3(0.);
 if(w>.01){float zz=p.z+5.2*(fb(p.xy*.02)-.5)+.10*al,ff=smoothstep(3.,.6,fp);c*=mix(1.,.74+.52*fb(vec2(zz*.42,al*.012)),ff);c=mix(c,vec3(.80,.90,.94),smoothstep(.60,.80,vn(vec2(zz*1.9,al*.03+5.)))*.42*w*ff);float di=smoothstep(.045,0.,abs(fract(zz*.061)-.5)*smoothstep(.3,.5,vn(vec2(zz*.05,al*.004))));c=mix(c,vec3(.17,.20,.24),di*.62*w*ff);
  float fl=fb(vec2(al*.36,p.z*.05)),sc=vn(vec2(al*1.5,p.z*1.2));c*=.86+.28*fl;bn=vec3((fl-.5)*1.5*w,(sc-.5)*.5*w*(1.-smoothstep(.1,1.2,fp)),0.);em=vec3(.010,.060,.105)*(.35+1.15*exp(-max(dp,0.)/24.))*w;}
 if(w<.5){float cr=smoothstep(.022,0.,abs(fb(p.xy*.10+vec2(4.,0.))-.5));vec3 fl2=mix(c*.72,vec3(.80,.90,.95),cr*.6*(1.-smoothstep(.3,2.5,fp)));fl2=mix(fl2,snow*1.08,smoothstep(.50,.66,fb(vec2(p.x*.045+2.,p.y*.11)))*.85);c=mix(fl2,c,w*2.);}
 return c;}
vec3 snowc(vec2 q,float fp,out vec3 bn){vec2 u=vec2(q.x*.8+q.y*.6,-q.x*.6+q.y*.8);vec4 a=texture(uSn,u/64.),b=texture(uSn,u/437.+.37);bn=vec3((a.xy-.5)*3.2*vec2(1.,.8)+(b.xy-.5)*2.2,0.);bn.xy=vec2(bn.x*.8-bn.y*.6,bn.x*.6+bn.y*.8);return mix(vec3(.58,.655,.78),vec3(.70,.735,.82),b.z)*(.90+.18*a.z);}
`;
// the ground: snow, rock, bare ice, the ribbon's rubble, bay ice, and what is groomed or grown. The slope is read from a map, not the mesh
export const ground = far => STUFF + `void main(){vec3 p=vP;float dist=length(cam-p),fp=dist*.0016;vec3 n;int k;vec2 q=p.xy;float sv0=1.,dp=0.;bool wall=false;
${far ? ` vec3 ft=texture(farT,(q-farm.xy)/farm.zw).rgb;n=vec3((ft.rg-.5)*2.,0.);n.z=sqrt(max(.02,1.-dot(n.xy,n.xy)));n=normalize(n);sv0=ft.b;k=1;` : `
 vec2 gq=(q-mapo.xy+.5)/mapo.zw;n=texture(uG,gq).xyz;n.z=sqrt(max(.0004,1.-dot(n.xy,n.xy)));n=normalize(n);vec3 gn=normalize(cross(dFdx(p),dFdy(p)));if(gn.z<0.)gn=-gn;vec2 wd=texture(uW,(q-mapo.xy+1.)/mapo.zw).rg*2.-1.;wall=gn.z<.6&&dot(wd,wd)>.04;if(wall){wd=normalize(wd);float gz=min(gn.z,.45);n=vec3(wd*sqrt(1.-gz*gz),gz);}
 vec2 jt=1.5*vec2(vn(q*1.1)-.5,vn(q*1.1+vec2(40.,0.))-.5);ivec2 im=ivec2(mapo.zw)-1;k=int(texelFetch(uK,clamp(ivec2(q+jt-mapo.xy+.5),ivec2(0),im),0).r);if(k==5||k==7)k=3;
 dp=textureLod(uTop,(q-mapo.xy+1.)/mapo.zw,0.).r*191.25-p.z;
 if(wall||n.z<.70){int kk=2;vec2 o=wall?wd:normalize(n.xy+1e-5);for(int i=0;i<3;i++){int e=int(texelFetch(uK,clamp(ivec2(q-o*(float(i)*2.+.5)-mapo.xy+.5),ivec2(0),im),0).r);if(e==1||e==6){kk=e;break;}}if(k!=3||p.z>2.||dp>6.)k=kk;}`}
 float sl=1.-n.z,n2=fb(q*.33);vec3 bn,em=vec3(0.),c;float gl=0.;vec3 snow=snowc(q,fp,bn);c=snow;
 if(k==1){vec3 b2;vec3 r=rockc(p,n,fp,b2);float cov=smoothstep(${far ? '.42,.20' : '.30,.17'},sl+.42*(fb(q*.045+vec2(0.,p.z*.05))-.5)+.16*(n2-.5));c=mix(r,snow,cov);bn=mix(vec3(b2.x*abs(n.y),-b2.x*abs(n.x),b2.y),bn,cov);}
${far ? '' : ` else if(k==6){float g=grain(q/4.3).g,g2=grain(vec2(p.x+p.z,p.y-p.z)/8.).r,bl=smoothstep(.52,.60,vn(q*.9));c=mix(vec3(.115,.105,.105),vec3(.20,.165,.14),bl)*(.35+g+.8*g2);float cov=smoothstep(.12,.05,sl+.5*(fb(q*.06)-.42));c=mix(c,snow,cov*.9);bn=vec3((g-.4)*1.1,(g2-.4)*1.1,0.);}
 else if(k==2){vec3 b2;float w=smoothstep(.12,.34,sl);c=icec(p,n,dp,fp,w,snow,b2,em);bn=vec3(b2.x*abs(n.y)*.9,-b2.x*abs(n.x)*.9,b2.y*w);gl=mix(.7,.45,w);c=mix(c,snow,smoothstep(.36,.20,sl)*smoothstep(9.,2.,dp)*w);}
 else if(k==3){float e=smoothstep(.52,.68,fb(q*.07));c=mix(snow*.93,vec3(.42,.60,.70),e*.75);gl=.35*e;if(sl>.3)c=mix(c,vec3(.40,.68,.76),.7);}
 else if(k==4){vec2 f=q*.3+vec2(uT*.25,uT*.12);c=vec3(.03,.22,.27);gl=1.2;em=vec3(.004,.05,.06);bn=vec3((vn(f)-.5)*.10,(vn(f+9.)-.5)*.10,0.);}
 vec2 hq=(q-mHb.xy+.25)/mHb.zw;vec3 mm=hq.x>.004&&hq.y>.004&&hq.x<.996&&hq.y<.996?texture(mH,hq).rgb:inmap(q,3.)?texture(mA,(q-mapo.xy+1.)/mapo.zw).rgb:vec3(0.);mm=(mm-.5)*16.;float fF=mm.r,fG=mm.g,fB=mm.b;
 if(max(max(fF,fG),fB)>-7.9){float nr=smoothstep(55.,7.,dist),tA=grain(q/1.7).b,tB=grain(q/.43+.3).b,aa=max(fwidth(q.x)+fwidth(q.y),.05)*.6;
  float mw=smoothstep(-.14,.14,sin((q.x*.86+q.y*.5)*.49087)),mw2=smoothstep(-.14,.14,sin((q.x*-.5+q.y*.86)*.49087));vec3 fair=mix(vec3(.50,.735,.86),vec3(.93,.97,.985),mw*.86+mw2*.14)*(.95+.08*n2);
  float cut=smoothstep(-aa,aa,fF)*(1.-smoothstep(.35,.55,sl)),edg=smoothstep(-1.9,-.3,fF)*(1.-cut)*(1.-smoothstep(.3,.5,sl));c=mix(c,vec3(.24,.40,.56),edg*.8);c=mix(c,fair,cut);bn=mix(bn,vec3(.045*sin((q.x*.5-q.y*.86)*19.635)*(1.-smoothstep(8.,34.,dist)),0.,0.),cut);gl*=1.-cut;em*=1.-cut;
  float ma=smoothstep(-5.5,-2.5,fG+6.8*(fb(q*.45)-.5))*(1.-smoothstep(.3,.5,sl));vec3 moss=mix(vec3(.20,.19,.055),vec3(.105,.15,.040),n2)*(.45+1.2*tA);c=mix(c,moss,ma);c=mix(c,vec3(.095,.18,.045)*(.6+.8*tA),smoothstep(-2.4,-2.,fG));
  vec3 grn=mix(vec3(.150,.300,.075),vec3(.180,.345,.090),smoothstep(-.1,.1,sin(q.x*2.0944)))*(.93+.14*tA)*mix(1.,.62+tB*.76,nr);float g=smoothstep(-aa,aa,fG);c=mix(c,grn,g);float gg=max(ma,g);bn*=1.-gg;gl*=1.-gg;em*=1.-gg;
  float bk=smoothstep(-aa,aa,fB);c=mix(c,vec3(.93,.94,.96),smoothstep(-1.3,-.2,fB)*(1.-bk)*.8*(1.-gg));c=mix(c,vec3(.052,.050,.054)*(.5+1.3*grain(q/2.2).g),bk);if(bk>.5){bn=vec3((n2-.5)*.25,0.,0.);gl=0.;em=vec3(0.);}}`}
 vec3 m=normalize(n+bn);float nl=max(0.,dot(m,sun)),s=${far ? 'sv0' : 'shade(p,n)'};vec3 F=fill(q+n.xy*1.6,n);vec3 o=c*(F*(1.+.35*(m.z-n.z))+SUNC*nl*s)+em;
 if(gl>0.){vec3 d=(p-cam)/dist,r=reflect(d,m);if(r.z>0.)o+=skyb(r)*(.03+.97*pow(1.-clamp(-dot(d,m),0.,1.),5.))*gl*.7;}oC=fin(o,1.);}`;
// the ship, the mammoth, the camp, the bergs: colour, stuff and the light that isn't the sun's come with each corner
export const VR = `in vec4 aC;in vec4 aL;out vec3 vP;out vec3 vN;out vec4 vE;out vec4 vL;void main(){vP=position;vN=normal;vE=aC;vec3 l=aL.rgb*1.2;vL=vec4(l*l,aL.w);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const thing = STUFF + `in vec4 vL;void main(){vec3 p=vP,n=normalize(vN);if(dot(n,cam-p)<0.&&vE.a*255.<7.)n=-n;float dist=length(cam-p),fp=dist*.0016;vec3 al=vE.rgb,c=al,m=n,em=vec3(0.);int k=int(vE.a*255.+.5);float tr=0.;
 if(k==4){float r=p.z/.34,fr=floor(r),e=abs(r-fr-.5),lf=1.-smoothstep(.05,.3,fp),h=h1(vec2(fr,floor((p.x-p.y)*.16+h1(vec2(fr,3.))*4.)));c=al*(.62+.5*h)*(.78+.4*vn(vec2((p.x-p.y)*.9,p.z*9.)))*(1.-.55*smoothstep(.42,.49,e)*lf);c=mix(c,vec3(.62,.70,.80),smoothstep(.52,.70,fb(vec2(p.x*.25+p.y*.2,p.z*.3)))*.42);if(n.z>.6)c=mix(c,vec3(.80,.84,.90),smoothstep(.36,.5,fb(p.xy*.4)));}
 else if(k==6){c=al*(.7+.5*vn(p.xz*2.));tr=.45;}
 else if(k==8){vec3 b2;float w=smoothstep(.2,.5,1.-abs(n.z));c=icec(p,n,max(0.,14.-p.z*.5),fp,w,vec3(.72,.77,.85),b2,em);if(n.z>.5)c=vec3(.76,.80,.87);m=normalize(n+vec3(b2.x*abs(n.y)*.6,-b2.x*abs(n.x)*.6,b2.y*.5));}
 else if(k==9)em=al*3.2;
 else if(k==10){float g=fb(vec2((p.x+p.y)*1.3,p.z*.35)),h=vn(vec2((p.x+p.y)*7.,p.z*1.1));c=al*(.5+.7*g+.4*h);m=normalize(n+vec3((h-.5)*.5,(h-.5)*.5,0.));em=c*(.26+.34*max(0.,m.z)+.22*max(0.,m.x));}
 float nl=dot(m,sun);nl=nl>0.?nl:-nl*tr;oC=fin(c*(vL.rgb+SUNC*nl*smoothstep(.1,.9,vL.w))+em,1.);}`;
export const pane = STUFF + `in vec4 vL;void main(){vec3 p=vP,n=normalize(cross(dFdx(p),dFdy(p))),d=normalize(p-cam);float c=abs(dot(n,d));vec3 r=reflect(d,n);r.z=abs(r.z);float cr=smoothstep(.03,0.,abs(fb(vec2(p.y*.21+p.x*.1,p.z*.21))-.5))*.30+.05+.10*fb(vec2(p.y*.6,p.z*.13)),f=.04+.5*pow(1.-c,5.);vec3 o=skyb(r)*f+vec3(.30,.50,.62)*cr*.55+vec3(.10,.20,.26)*.12;float a=clamp(f+cr*.8+.14,0.,.9);oC=vec4(tone(o/a),a);}`;
export const water = `void main(){vec3 p=vP;vec3 d=normalize(p-cam);float dist=length(p-cam);vec2 q=p.xy;float k=.034*smoothstep(260.,15.,dist)+.005;vec2 f=q*.35+vec2(uT*.05,uT*.09);float a=fb(f);vec3 n=normalize(vec3((a-fb(f+vec2(.3,0.)))*k*11.,(a-fb(f+vec2(0.,.3)))*k*11.,1.));vec3 r=reflect(d,n);r.z=abs(r.z)+.01;r=normalize(r);
 bool hit=false,in1=inmap(q,2.);vec3 h;if(in1){float t=2.;for(int i=0;i<STEPS;i++){h=p+r*t;vec2 e=(h.xy-mapo.xy)/2.;if(e.x<0.||e.y<0.||e.x>=mapo.z/2.||e.y>=mapo.w/2.)break;if(texelFetch(uH,ivec2(e),0).r>h.z){hit=true;break;}t=t*GROW+.6;if(h.z>60.)break;}}
 vec3 rc=skyc(r,0.);if(hit){float w=clamp(h.z/30.,0.,1.);rc=mix(vec3(.16,.32,.46),vec3(.55,.66,.76),w)*(fill(h.xy,vec3(0.,0.,1.))*1.1+SUNC*.35*step(.5,shade(h,vec3(0.))));}
 float fr=.025+.975*pow(1.-clamp(-dot(d,n),0.,1.),5.);vec3 c=mix(vec3(.006,.030,.045),rc*.92,fr);
 // the pack: flat plates of ice lying on the water, from the map near by and drawn cell by cell beyond it
 float op,id;if(in1){vec2 m=texture(uPk,(q-mapo.xy+.5)/mapo.zw).rg;op=smoothstep(.42,.58,m.r);id=m.g+.12*smoothstep(.95,.6,m.r);}
 else{float s=34.;vec2 X=vec2(q.x/s+.35*fb(q*.02),q.y/s),i=floor(X);float A=9.,B=9.;vec2 I=i;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 j=i+vec2(x,y);float e=length(X-j-vec2(h1(j+500.),h1(j+77.)));if(e<A){B=A;A=e;I=j;}else if(e<B)B=e;}float pr=fb(q*.0022+vec2(3.,1.))+.22*(h1(I+4.)-.5);op=smoothstep(.03,.03+max(.02,dist*.0016/s/max(.05,-d.z)),B-A)*smoothstep(.44,.48,pr)*(1.-smoothstep(2500.,5200.,dist));id=h1(I+8.);}
 if(op>0.){vec3 L=in1?fill(q,vec3(0.,0.,1.))+SUNC*sun.z*shade(vec3(q,.2),vec3(0.,0.,1.)):vec3(.24,.30,.48)+SUNC*sun.z;c=mix(c,vec3(.68,.74,.83)*(.84+.18*id)*(.93+.14*fb(q*.4))*L,op);}
 oC=fin(c,1.);}`;
// things drawn many times: aP place and turn, aQ sizes, kind, chance
export const VI = `in vec4 aP;in vec4 aQ;out vec3 vP;out vec3 vN;out vec4 vE;void main(){float c=cos(aP.w),s=sin(aP.w);vec3 q=position*vec3(aQ.x,aQ.x,aQ.y);vP=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z)+aP.xyz;vN=vec3(normal.x*c-normal.y*s,normal.x*s+normal.y*c,normal.z);vE=vec4(aQ.zw,position.z,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const lump = STUFF + `void main(){vec3 p=vP,n=normalize(cross(dFdx(p),dFdy(p)));if(dot(n,cam-p)<0.)n=-n;vec3 b2;vec3 c=rockc(p,n,length(cam-p)*.0016,b2)*(vE.x>.5?vec3(1.15,.95,.78):vec3(.9,.86,.84));c=mix(c,vec3(.66,.71,.80),smoothstep(.72,.9,n.z)*smoothstep(.4,.6,vE.y));oC=fin(c*(fill(p.xy,n)*(.65+.35*clamp(n.z+.6,0.,1.))+SUNC*max(0.,dot(n,sun))*shade(p,n)),1.);}`;
// a marker flag: aT.x how far along the cloth (0 the pole)
export const VFLAG = `uniform float uT;in vec4 aP;in vec4 aQ;in float aT;out vec3 vP;out vec3 vN;out vec4 vE;void main(){float w=aT*(.22*sin(uT*5.+aP.x+aT*4.)+.10*sin(uT*8.3+aP.y*2.+aT*7.)),a=aP.w+.18*sin(uT*.7+aP.x*.1),c=cos(a),s=sin(a);vec3 q=vec3(position.x*aQ.y,position.y+w*.45,position.z*aQ.x-aT*.10);vP=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z)+aP.xyz;vN=normalize(vec3(-s,c,.1)+vec3(c,s,0.)*w);vE=vec4(aT>0.?1.:0.,0.,0.,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const flag = `void main(){vec3 p=vP,n=normalize(vN);float w=abs(dot(n,sun));vec3 c=vE.x>0.?vec3(1.,.20,.05):vec3(.32,.24,.16);oC=fin(c*(fill(p.xy,vec3(0.,0.,1.))*1.15+SUNC*(.25+.6*w)*shade(p,vec3(0.,0.,1.))),1.);}`;
export const dome = `void main(){vec3 d=normalize(vN);oC=vec4(tone(d.z>0.?skyc(d,1.):skyb(vec3(d.xy,.02))),1.);}`;
