// Wrecker's Reach's shaders (drawn by reach-world.js; global THREE). Everything is lit here, not by Three's lights: the low sun
// from one map worked out ahead of time (uS: how high the shade reaches over each metre), every other light from another (uF),
// the haze from distance (fin). Every fragment comes out finished (tone mapped, sRGB). Land axes: Z up, X east, Y north. The
// formulas are the still-picture renderer's (tools/wreckersreach/reef/rt.c), so a change of colour goes in both.
export const LIB = `precision highp float;precision highp int;precision highp usampler2D;
uniform float uT;uniform sampler2D uN,uF,gr,td,sky,mA,mH,farT,uW;uniform highp sampler2D uS,uG,uH;uniform usampler2D uK;uniform vec4 mapo,mHb,farm;uniform vec3 sun,cam;
const vec3 SUNC=vec3(6.1,4.75,3.15);
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture(uN,(i+f+.5)/256.).r;}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.29+vn(p*4.3+3.)*.16;}
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 grain(vec2 p){return pow(texture(gr,p).rgb,vec3(2.2))*1.5;}   // r rock from above, g sand, b rock faces
float turf(vec2 p){return pow(texture(td,p).g,2.2);}
bool inmap(vec2 p,float m){return p.x>mapo.x+m&&p.y>mapo.y+m&&p.x<mapo.x+mapo.z-m&&p.y<mapo.y+mapo.w-m;}
// on the ground, how much of the sun gets past everything (b); more than a metre or two over it (a: the ground's height), over the
// shade of the land, hulls and walls (r); and the dune grass (g), softly
float lit1(vec4 h,float z){return mix(h.b,smoothstep(h.r-.35,h.r+.45,z),smoothstep(.9,2.6,z-h.a))*mix(.62,1.,smoothstep(h.g-.5,h.g+.3,z));}
// four spots looked up on their own and then blended, so a shadow's edge is soft and not a row of 1 m teeth
float shade(vec3 p,vec3 n){vec2 g=p.xy+n.xy*1.1-mapo.xy;if(g.x<0.||g.y<0.||g.x>mapo.z-2.||g.y>mapo.w-2.)return 1.;float z=p.z+n.z*.3+.12;ivec2 i=ivec2(g);vec2 f=smoothstep(0.,1.,fract(g));
 return mix(mix(lit1(texelFetch(uS,i,0),z),lit1(texelFetch(uS,i+ivec2(1,0),0),z),f.x),mix(lit1(texelFetch(uS,i+ivec2(0,1),0),z),lit1(texelFetch(uS,i+ivec2(1,1),0),z),f.x),f.y);}
vec3 fill(vec2 p,vec3 n){vec2 q=(p-mapo.xy+1.)/mapo.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return mix(vec3(.62,.50,.36),vec3(.95,.98,1.05),.5+.5*n.z);vec3 c=textureLod(uF,q,0.).rgb*1.6;return c*c;}
// haze: gold toward the sun, slate blue under the storm
vec3 hzc(vec3 d){float g=pow(.5+.5*dot(normalize(d.xy+1e-4),normalize(sun.xy)),3.);return mix(vec3(.58,.74,.94),vec3(2.4,1.72,1.02),g);}
vec3 skyc(vec3 d){float u=fract(atan(d.x,d.y)/6.2831853),w=min(acos(clamp(d.z,-1.,1.))/3.14159265*2.,.998);vec3 c=lin(textureLod(sky,vec2(u,1.-w),0.).rgb)*4.;return mix(c,hzc(d),exp(-max(0.,d.z)*22.)*.6);}
`;
export const FIN = `in vec3 vP;in vec3 vN;in vec4 vE;out vec4 oC;
vec3 tone(vec3 x){x*=.29;x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);x=pow(x,vec3(1./2.2));float g=dot(x,vec3(.3,.6,.1));return clamp(g+(x-g)*1.14,0.,1.);}
vec3 haze(vec3 c,vec3 p){vec3 d=p-cam;float L=max(length(d),.01);d/=L;float f=1.-exp(-L/4300.*exp(-max(0.,cam.z+d.z*L*.5-40.)/420.));return mix(c,hzc(d)*.92,f*.94);}
vec4 fin(vec3 c,float a){if(isnan(c.r+c.g+c.b))c=vec3(.6);return vec4(tone(haze(c,vP)),a);}
`;
export const V0 = `out vec3 vP;out vec3 vN;out vec4 vE;void main(){vP=position;vN=normal;vE=vec4(0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const STUFF = `
// the reef: slate in tilted beds, weed at its foot, lichen higher up
vec3 slate(vec3 p,vec3 n,float fp,out vec3 bn){float al=p.x*.956+p.y*.292,q=-p.x*.292+p.y*.956;float w=smoothstep(.25,.6,1.-n.z);float A=grain(vec2(al,p.z+q*.3)/9.).b,B=grain(vec2(al+5.,p.z*1.5+q*.4)/3.1).b,C=grain(p.xy/5.).r;float C2=grain(p.xy/1.9+.4).r;float g=mix(C*.55+C2*.45,A*.6+B*.4,w);vec3 c=mix(vec3(.115,.112,.118),vec3(.185,.155,.128),smoothstep(.4,.7,fb(vec2(al*.03+3.,q*.12))))*(.30+1.75*g);
 float bw=1.5*fb(vec2(al,q)*.06)+.35*fb(vec2(al,q)*.5),bd=fract((q*.95+p.z*.33)/1.7+bw);c*=1.-.55*smoothstep(.17,0.,bd)*smoothstep(.34,.58,fb(vec2(al*.16+7.,q*.3)))*(1.-smoothstep(.3,1.6,fp));float jn=abs(fb(vec2(al*.34,q*.12+p.z*.3))-.5);c*=1.-.45*smoothstep(.022,0.,jn)*(1.-smoothstep(.2,1.,fp));float bd2=fract((q*.95+p.z*.33)/5.3+bw*.35);c=mix(c,vec3(.42,.36,.28)*(.4+1.1*g),smoothstep(.80,.86,bd2)*smoothstep(1.,.95,bd2)*.65);
 float wd=smoothstep(1.7,.2,p.z+.9*(fb(p.xy*.2)-.5));c=mix(c,vec3(.085,.088,.030)*(.4+1.4*C),wd*smoothstep(.40,.6,fb(p.xy*.35)));float li=smoothstep(.60,.72,fb(vec2(p.x*.5+9.,p.y*.5+p.z*.5)))*smoothstep(3.5,6.,p.z);c=mix(c,vec3(.42,.38,.20),li*.5);bn=vec3((A-.4)*1.2*w,(B-.4)*.7*w,(C-.4)*.8);return c;}
vec3 planks(vec3 p,vec3 n,vec3 al,float fp,out vec3 bn){float u=abs(n.x)>abs(n.y)?p.y:p.x;float r=p.z/.36,lf=1.-smoothstep(.06,.35,fp);float e=abs(fract(r)-.5),ri=floor(r);float h=h1(vec2(ri,floor(u*.17+h1(vec2(ri,3.))*4.)));float g=vn(vec2(u*.8+ri*3.1,p.z*11.)),g2=fb(vec2(u,p.z)*.5);vec3 c=al*(.60+.55*h)*(.72+.45*g)*(.8+.4*g2)*(1.-.62*smoothstep(.41,.49,e)*lf);float wet=smoothstep(9.6,7.4,p.z+1.6*(g2-.5));c=mix(c,vec3(.10,.105,.052)*(.6+.8*g),wet*.55);bn=vec3(0.,0.,smoothstep(.36,.5,e)*(fract(r)>.5?1.:-1.)*.35*lf);return c;}
vec3 masonry(vec3 p,vec3 n,float fp,vec3 tint,out float bmp){vec2 u=n.z>.7?p.xy:vec2(abs(n.x)>abs(n.y)?p.y:p.x,p.z);float r=floor(u.y/.85),uu=u.x/1.9+.5*mod(r,2.)+.23*h1(vec2(r,3.)),c=floor(uu);float fx=abs(fract(uu)-.5)*1.9,fy=abs(fract(u.y/.85)-.5)*.85;float e=max(fx-.87,fy-.365);float j=smoothstep(-.05,.04,e)*(1.-smoothstep(.10,.5,fp));float h=h1(vec2(r*7.+c,c*3.+1.));float g=grain(u/4.1).b;vec3 col=tint*(.45+1.1*g)*(.74+.42*h)*(.8+.4*fb(u*.13));bmp=(1.-j)*.7+.3*g;return col*(1.-.5*j);}
`;
// the ground: sand, wet sand, fescue, slate, quay stone, ships' decks and what is mown. The slope is read from a map, not the mesh
export const ground = far => STUFF + `void main(){vec3 p=vP;vec2 q=p.xy;float dist=length(cam-p),fp=dist*.0016;vec3 n;int k;float sv0=1.;
${far ? ` vec3 ft=texture(farT,(q-farm.xy)/farm.zw).rgb;n=vec3((ft.rg-.5)*2.,0.);n.z=sqrt(max(.02,1.-dot(n.xy,n.xy)));n=normalize(n);sv0=ft.b;k=0;float fF=-30.,fG=-30.,fB=-30.;` : `
 vec2 gq=(q-mapo.xy+.5)/mapo.zw;n=texture(uG,gq).xyz;n.z=sqrt(max(.0004,1.-dot(n.xy,n.xy)));n=normalize(n);vec3 gn=normalize(cross(dFdx(p),dFdy(p)));if(gn.z<0.)gn=-gn;vec2 wd=texture(uW,(q-mapo.xy+1.)/mapo.zw).rg*2.-1.;bool wall=gn.z<.6&&dot(wd,wd)>.04;if(wall){wd=normalize(wd);float gz=min(gn.z,.45);n=mix(vec3(wd*sqrt(1.-gz*gz),gz),gn,.5);n=normalize(n);}
 vec2 jt=vec2(vn(q*1.3)-.5,vn(q*1.3+vec2(40.,0.))-.5);ivec2 im=ivec2(mapo.zw)-1;k=int(texelFetch(uK,clamp(ivec2(q+jt-mapo.xy+.5),ivec2(0),im),0).r);if(k==2||k==7||k==6)k=int(texelFetch(uK,clamp(ivec2(q-mapo.xy+.5),ivec2(0),im),0).r);
 bool pit=int(texelFetch(uK,clamp(ivec2(q-mapo.xy+.5),ivec2(0),im),0).r)==8;if(k==8)k=0;
 if(wall&&k!=1&&k!=2&&k!=7)for(int i=0;i<3;i++){int e=int(texelFetch(uK,clamp(ivec2(q-wd*(float(i)*1.4+.6)-mapo.xy+.5),ivec2(0),im),0).r);if(e==1||e==2||e==7){k=e;break;}}
 vec2 hq=(q-mHb.xy+.25)/mHb.zw;vec3 mm=hq.x>.004&&hq.y>.004&&hq.x<.996&&hq.y<.996?texture(mH,hq).rgb:inmap(q,3.)?texture(mA,(q-mapo.xy+1.)/mapo.zw).rgb:vec3(0.);mm=(mm-.5)*16.;float fF=mm.r,fG=mm.g,fB=mm.b;if(pit){if(fB>-.3)discard;n=normalize(mix(n,vec3(0.,0.,1.),.92));}`}
 float sl=1.-n.z,gl=0.;vec3 bn=vec3(0.),c;float n1=fb(q*.02),n2=fb(q*.31);
 vec3 sand=mix(vec3(.62,.52,.375),vec3(.74,.655,.50),n1);float sg=grain(q/7.3).g;sand*=(.90+.18*n2)*(.80+.42*sg)*.88;
 float wz=p.z+fb(q*.05)-.5,wet=smoothstep(2.7,1.4,wz);sand=mix(sand,mix(vec3(.30,.255,.195),vec3(.36,.305,.235),n2)*(.85+.25*sg),wet);if(sl<.05)gl=max(smoothstep(1.5,.35,wz)*smoothstep(.38,.60,fb(vec2(q.x*.03+4.,q.y*.055))),.35*wet);
 {float wa=q.x*.79-q.y*.613+5.5*fb(q*vec2(.045,.03))+1.2*vn(q*vec2(.22,.13));float f1=1.-smoothstep(.035,.12,fp),f2=1.-smoothstep(.5,2.2,fp),st=smoothstep(.42,.25,sl)*(1.-wet*.6);float a=sin(wa*14.96),b=sin((wa+3.*fb(q*.02))*.9666);float rp=(.105*a*f1*smoothstep(.25,.6,fb(q*.06+vec2(0.,3.))+.15)+.08*b*f2)*st;bn=vec3(-rp*.79,rp*.613,0.);sand*=1.+.05*a*f1*st;if(k==3||k==5)bn*=.4;}
 float wl=smoothstep(.35,0.,abs(wz-2.55+.5*(vn(q*.11)-.5)))*smoothstep(.45,.62,fb(q*.7));if(k==0)sand=mix(sand,vec3(.10,.085,.05),wl*.7*smoothstep(.10,.03,sl));c=sand;
 // fescue and marram over the older dunes, thin on the crests and the slip faces
 if(k==0&&p.z>3.4){float cov=fb(vec2(q.x*.024+7.,q.y*.024))*.62+fb(vec2(q.x*.12,q.y*.12+5.))*.38;float lee=smoothstep(.10,.20,sl)*smoothstep(0.,.4,n.x*.79-n.y*.613);float veg=smoothstep(.44,.56,cov-.20*lee-.05*smoothstep(20.,34.,p.z)+.17*smoothstep(-8.,-5.,max(fF,fG))+${far ? '.05' : '0.'})*smoothstep(3.4,5.2,p.z+1.5*(n2-.5));
  float tA=turf(q/2.3),tC=fb(q*.8);vec3 g1=mix(vec3(.255,.225,.090),vec3(.44,.345,.155),smoothstep(.36,.66,fb(vec2(q.x*.06+5.,q.y*.06))));g1=mix(g1,vec3(.155,.185,.060),smoothstep(.55,.75,fb(vec2(q.x*.035,q.y*.035+8.)))*.7);g1*=(.38+1.25*tA)*(.72+.56*tC);float br=smoothstep(.42,.60,tC*.6+vn(q*2.3)*.4+.45*(veg-.5));veg*=mix(br,1.,smoothstep(.3,1.5,fp)*.6);c=mix(c,g1,veg*.94);bn*=1.-veg;bn.x+=(tA-.4)*.7*veg;bn.y+=(tC-.5)*.9*veg;gl*=1.-veg;}
${far ? '' : ` if(k==1){vec3 b2;c=slate(p,n,fp,b2);bn=vec3(b2.x*abs(n.y)+b2.z*.5,-b2.x*abs(n.x)+b2.z*.4,b2.y);float d=smoothstep(.46,.62,fb(vec2(q.x*.10+3.,q.y*.16))+.10*(n2-.5))*smoothstep(.10,.03,sl)*smoothstep(.4,1.6,p.z);c=mix(c,sand,d*.8);gl=p.z>2.5?0.:.55*smoothstep(2.2,.4,p.z)*(1.-d);}
 else if(k==2){float bp;c=masonry(p,n,fp,vec3(.40,.385,.36),bp);bn=vec3(0.,0.,(bp-.6)*.4);float mo=smoothstep(.5,.68,fb(vec2(q.x*.3,q.y*.3+p.z*.3)))*smoothstep(9.5,6.5,p.z);c=mix(c,vec3(.10,.115,.04),mo*.7);if(n.z>.8)c=mix(c,sand,smoothstep(.46,.62,fb(q*.12))*.8);}
 else if(k==5){c=mix(sand,vec3(.36,.32,.25),.55);float mc=smoothstep(.03,0.,abs(fb(vec2(q.x*.45+5.,q.y*.45))-.5))*(1.-smoothstep(.1,.6,fp));c*=1.-.08*mc;}
 else if(k==7){vec3 b2;if(n.z>.7)c=vec3(.36,.33,.285)*(.6+.7*fb(q*.6));else{c=planks(p,n,vec3(.40,.365,.315),fp,b2);bn=b2;}}
 if(max(max(fF,fG),fB)>-7.9){float nr=smoothstep(32.,5.,dist),tA=turf(q/1.7),tB=turf(q/.43+.3),tC=turf(q/9.1);float bl=mix(1.,.30+tB*1.4,nr)*mix(1.,.62+tA*.76,smoothstep(75.,12.,dist))*(.86+.28*tC);
  vec3 rough=mix(vec3(.215,.215,.075),vec3(.46,.375,.165),smoothstep(.36,.64,fb(q*.13+vec2(5.,0.))))*(.40+1.2*tA)*(.8+.4*n2)*mix(1.,.55+tB*.9,nr);
  float mw=smoothstep(-.12,.12,sin((q.x*.86+q.y*.5)*.50671)),mw2=smoothstep(-.1,.1,sin((q.x*-.7+q.y*.72)*.50671));vec3 fair=mix(vec3(.105,.185,.045),vec3(.150,.240,.062),mw)*mix(.95,1.05,mw2)*bl*(.86+.28*n2);fair=mix(fair,vec3(.27,.265,.10)*bl,smoothstep(.55,.78,fb(q*.09+vec2(3.,0.)))*.36);
  vec3 grn=mix(vec3(.135,.275,.078),vec3(.158,.312,.090),smoothstep(-.1,.1,sin(q.x*2.0944)))*(.93+.14*tA)*mix(1.,.62+tB*.76,nr);
  bool hd=k==2||k==7||k==1;float hard=(hd||k==3||k==5)?1.:0.;float tE=max(fF,fG)+mix(6.5,1.2,hard)+(hard>.5?1.4:5.5)*(fb(q*.33)-.5)*2.+.9*(vn(q*3.)-.5);float nb=1.-smoothstep(-2.2,-1.4,fB)*(k==0?1.:0.);float w=smoothstep(-.8,.8,tE)*(1.-smoothstep(.42,.62,sl)*nb);float ste=1.-smoothstep(.46,.60,sl)*nb;if(hd){w=0.;ste=0.;}
  c=mix(c,rough,w);float aa=max(fwidth(q.x)+fwidth(q.y),.05)*.6;float cut=smoothstep(-aa,aa,fF)*ste;c=mix(c,fair,cut);c=mix(c,fair*1.12,smoothstep(-aa,aa,fG+3.2)*ste);float g=smoothstep(-aa,aa,fG);c=mix(c,grn,g);
  float bk=smoothstep(-aa,aa,fB);vec3 bs=vec3(.80,.71,.55)*(.92+.12*fb(q*2.2));
  if(k==6){float st=fract(p.z/.55+.6*fb(q*.12));bs=mix(vec3(.70,.61,.46),vec3(.78,.69,.53),fb(q*.25))*(.90+.16*fb(q*1.9));bs*=1.-.16*smoothstep(.16,.30,sl)*smoothstep(.55,.9,st);float wa=q.x*.79-q.y*.613+2.5*fb(q*vec2(.09,.06));bs*=1.+.10*sin(wa*13.66)*(1.-smoothstep(.04,.14,fp))*smoothstep(.2,.08,sl);}
  else if(k==0){float tw=smoothstep(.10,.20,sl);float ly=fract(p.z/.16);bs=mix(bs,vec3(.175,.160,.068)*(.7+.5*n2)*(1.-.45*smoothstep(.3,0.,ly)*(1.-smoothstep(.03,.15,fp))),tw);}
  c=mix(c,vec3(.10,.10,.03),smoothstep(-.8,-.08,fB)*(1.-bk)*(k==6?.25:.7)*w);c=mix(c,bs,bk);float al=max(w,max(cut,bk));bn*=1.-al;gl*=1.-al;bn.xy+=(vec2(tB,tA)-.4)*.5*nr*al*(1.-g*.7)*(1.-bk);}`}
 vec3 m=normalize(n+bn);float nl=max(0.,dot(m,sun)),sv=${far ? 'sv0' : 'shade(p,n)'};vec3 F=fill(q+n.xy*1.6,n);vec3 o=c*.90*(F*(1.+.35*(m.z-n.z))+SUNC*nl*sv);
 if(gl>0.){vec3 d=normalize(p-cam),r=reflect(d,m);if(r.z>0.){float f=(.03+.97*pow(1.-clamp(-dot(d,m),0.,1.),5.))*gl;o=mix(o,(skyc(r)+SUNC*pow(max(0.,dot(r,sun)),90.)*.8*sv)*.9,f);}}
 oC=fin(o,1.);}`;
// ships, walls and buildings: colour, what it is made of and the light that isn't the sun's come with each corner
export const VR = `in vec4 aC;in vec4 aL;out vec3 vP;out vec3 vN;out vec4 vE;out vec4 vL;void main(){vP=position;vN=normal;vE=aC;vec3 l=aL.rgb*1.6;vL=vec4(l*l,aL.w);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const thing = STUFF + `in vec4 vL;void main(){vec3 p=vP,n=normalize(vN);float dist=length(cam-p),fp=dist*.0016;vec3 al=vE.rgb;int k=int(vE.a*255.+.5);vec3 c=al,m=n;float tr=0.;
 if(k==9){oC=fin(al*7.,1.);return;}
 if(k==1){float bp;c=masonry(p,n,fp,al,bp);}
 else if(k==4){vec3 b2;c=planks(p,n,al,fp,b2);if(abs(n.z)<.7)m=normalize(n+b2);}
 else if(k==10){c=al*(.92+.12*fb(p.xy*2.2))*(.85+.35*grain(p.xy/7.3).g);}
 else if(k==5){c=al*(.72+.5*fb(vec2((p.x+p.y)*3.,p.z*.6)));}
 else if(k==6){c=al*(.75+.5*vn(p.xz*2.));tr=.35;}
 else if(k==7){float r=p.z/.32,u=abs(n.x)>abs(n.y)?p.y:p.x;float h=h1(vec2(floor(r),floor(u/.5+.5*mod(floor(r),2.))));c=al*(.75+.4*h)*(1.-.4*smoothstep(.2,0.,fract(r))*(1.-smoothstep(.1,.4,fp)));}
 else if(k==8){c=al*(.72+.2*fb(vec2(p.x*.7+p.y*.7,p.z*.7)));c=mix(c,al*.62,smoothstep(.55,.75,fb(vec2((p.x+p.y)*.5,p.z*.12)))*.4);}
 float nl=dot(m,sun);nl=nl>0.?nl:-nl*tr;oC=fin(c*(vL.rgb+SUNC*nl*smoothstep(.08,.92,vL.w)),1.);}`;
// the sea: swell and chop, the sky and the ships mirrored in it, surf on the beach and white water round the reef; the lagoon lies nearly still
export const water = `vec2 gd(vec2 u,float e){float a=fb(u);return vec2(fb(u+vec2(e,0.))-a,fb(u+vec2(0.,e))-a);}
void main(){vec3 p=vP;vec3 d=normalize(p-cam);float dist=length(p-cam),fp=dist*.0016;vec2 q=p.xy;bool in1=inmap(q,2.);float dep=in1?-texture(uG,(q-mapo.xy+.5)/mapo.zw).b:q.x<0.?9.:5.;bool lag=in1&&q.x>150.;float open=in1?smoothstep(.2,4.,dep)*(lag?.25:1.):(q.x>0.&&q.y<1700.?.35:1.);float a1=1.-smoothstep(.10,.7,fp),a2=1.-smoothstep(.6,4.,fp),a3=1.-smoothstep(4.,22.,fp);
 float x=q.x*.94+q.y*.34,y=-q.x*.34+q.y*.94;vec3 n=vec3(0.,0.,1.);x-=uT*(lag?.25:1.5);
 n.xy-=gd(vec2(x/19.+1.1*fb(vec2(x*.01,y*.012)),y/52.),.06)*vec2(1.5,.9)*open*a3;n.xy-=gd(vec2(x/3.6+2.-uT*.12,y/8.5),.08)*vec2(1.15,.8)*(.35+.65*open)*a2;if(a1>0.)n.xy-=gd(vec2(x/.7-uT*.5,y/1.2),.1)*vec2(.5,.4)*a1;
 n.xy=vec2(n.x*.94-n.y*.34,n.x*.34+n.y*.94);n=normalize(n);vec3 r=reflect(d,n);r.z=max(r.z,.01);r=normalize(r);
 vec3 h;float hit=0.;if(in1){float t=2.;for(int i=0;i<STEPS;i++){h=p+r*t;vec2 e=(h.xy-mapo.xy)/2.;if(e.x<0.||e.y<0.||e.x>=mapo.z/2.||e.y>=mapo.w/2.)break;if(texelFetch(uH,ivec2(e),0).r>h.z){hit=1.;break;}t=t*GROW+.6;if(h.z>70.)break;}}
 vec3 rc=skyc(r);float sp=max(0.,dot(r,sun));rc+=SUNC*(pow(sp,420.)*mix(1.6,5.,a2)+pow(sp,60.)*.35);if(hit>0.){vec3 g=h.z>4.?vec3(.36,.30,.17):vec3(.24,.21,.17);rc=haze(g*(fill(h.xy,vec3(0.,0.,1.))*.9+SUNC*.30*step(.5,shade(h,vec3(0.)))),h);}
 float f=.022+.978*pow(1.-clamp(-dot(d,n),0.,1.),5.);vec3 body=mix(vec3(.17,.21,.165),vec3(.030,.098,.105),smoothstep(0.,1.9,dep));body=mix(body,vec3(.016,.052,.070),smoothstep(1.8,6.,dep))*1.5;vec3 c=mix(body,rc,f);
 float fo=0.;if(in1){float nz=fb(q*.45),n3=fb(q*1.7+vec2(uT*.05,0.)),ln=fb(vec2(q.x*.035+3.,q.y*.022));float d2=dep+.7*(ln-.5),lace=smoothstep(.42,.60,n3*.55+nz*.45);
  if(!lag&&q.x<-40.){float sw=.16*sin(uT*.55+q.y*.012+4.*ln);fo=smoothstep(.42,.05,d2+sw)*(.35+.65*lace);for(int i=0;i<2;i++){float ph=fract(uT/15.+float(i)*.5+.35*fb(vec2(q.y*.006,float(i)*7.)));float at=mix(2.3,.45,ph);fo=max(fo,smoothstep(.24,0.,abs(d2-at))*lace*smoothstep(.40,.55,fb(vec2(q.x*.02,q.y*.017+9.+float(i)*4.)))*smoothstep(0.,.2,ph)*smoothstep(1.,.8,ph));}}
  else fo=smoothstep(.16,.02,dep)*lace*.7;
  if(q.x<-236.){vec2 o=vec2(4.5,0.);vec2 e=(q-mapo.xy+.5)/mapo.zw;float g=max(max(texture(uG,e-o.xy/mapo.zw).b,texture(uG,e+o.xy/mapo.zw).b),max(texture(uG,e-o.yx/mapo.zw).b,texture(uG,e+o.yx/mapo.zw).b));fo=max(fo,smoothstep(-.1+.4*sin(uT*.7+q.x*.05),1.1,g)*smoothstep(.36,.52,nz*.5+n3*.5));}}
 else if(q.x<-300.)fo=smoothstep(.70,.76,fb(vec2(q.x*.03-uT*.02,q.y*.018)))*smoothstep(.5,.62,fb(q*.3))*.7*smoothstep(900.,300.,dist);
 if(fo>.01)c=mix(c,vec3(.80,.82,.82)*(SUNC*max(0.,sun.z)*shade(p+vec3(0.,0.,.1),n)+vec3(.62,.72,.92)),fo*.92);
 oC=fin(c,1.);}`;
// things drawn many times: aP place and turn, aQ sizes, kind, chance
export const VI = `in vec4 aP;in vec4 aQ;out vec3 vP;out vec3 vN;out vec4 vE;void main(){float c=cos(aP.w),s=sin(aP.w);vec3 q=position*vec3(aQ.x,aQ.x,aQ.y);vP=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z)+aP.xyz;vN=normal;vE=vec4(aQ.zw,position.z,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const lump = STUFF + `void main(){vec3 p=vP,n=normalize(cross(dFdx(p),dFdy(p)));if(dot(n,cam-p)<0.)n=-n;vec3 b2;vec3 c=slate(p,n,length(cam-p)*.0016,b2);oC=fin(c*(fill(p.xy+n.xy*.8,n)*(.6+.4*clamp(n.z+.6,0.,1.))+SUNC*max(0.,dot(n,sun))*shade(p,n)),1.);}`;
// a tussock: blades bending down wind, gusts running through them. aB: how far along its blade a corner is, that blade's own tone
export const VGRASS = `uniform float uT;in vec4 aP;in vec4 aQ;in vec2 aB;out vec3 vP;out vec3 vN;out vec4 vE;void main(){float c=cos(aP.w),s=sin(aP.w);vec3 q=position*vec3(aQ.xx,aQ.y);q=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z);float g=.5+.5*sin(uT*1.7-(aP.x*.79-aP.y*.613)*.16+aP.y*.05),k=aB.x*aB.x*aQ.y;q.xy+=vec2(.79,-.613)*k*(.50+.22*g+.05*sin(uT*7.+aP.x*3.));q.z-=k*(.10+.08*g);vP=q+aP.xyz;vN=vec3(normal.x*c-normal.y*s,normal.x*s+normal.y*c,normal.z);vE=vec4(aB,aQ.w,aQ.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const grass = `void main(){vec3 p=vP,n=normalize(vN);float w=dot(n,sun);w=w>0.?w:-w*.55;vec3 c=mix(vec3(.155,.170,.062),vec3(.37,.30,.135),clamp(vE.y*.75+(vE.z-.5)*.5+.12,0.,1.))*mix(.45,1.05,vE.x);oC=fin(c*(fill(p.xy,vec3(0.,0.,1.))*(.45+.55*vE.x)+SUNC*w*shade(p+vec3(0.,0.,.25),vec3(0.,0.,1.))),1.);}`;
// gulls: circling and flapping
export const VGULL = `uniform float uT;in vec4 aP;in vec4 aQ;in float aF;out vec3 vP;out vec3 vN;out vec4 vE;void main(){float w=uT*(.10+.08*aQ.w)*(aQ.w>.5?1.:-1.)+aP.w,R=14.+22.*fract(aQ.w*7.3),a=w+(aQ.w>.5?1.5708:-1.5708),c=cos(a),s=sin(a);vec3 q=position*aQ.x;q.z+=aF*aQ.x*(.25+.55*sin(uT*5.+aQ.w*40.)*smoothstep(-.2,.5,sin(uT*.31+aQ.w*30.)));vP=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z)+aP.xyz+vec3(cos(w)*R,sin(w)*R,2.*sin(uT*.2+aQ.w*20.));vN=vec3(0.,0.,1.);vE=vec4(0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const gull = `void main(){oC=fin(vec3(.82,.83,.84)*(vec3(.75,.8,.95)+SUNC*.32),1.);}`;
export const dome = `void main(){vec3 d=normalize(vN);if(d.z<0.)d=vec3(d.xy,0.);float c=dot(d,sun);oC=vec4(tone(skyc(d)+vec3(1.,.74,.42)*exp(-(1.-c)*900.)*6.),1.);}`;
