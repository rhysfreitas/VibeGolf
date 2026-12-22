// The Buried Kingdom's shaders (drawn by dune-world.js; global THREE). Everything is lit here, not by Three's lights: the sun
// from one map worked out ahead of time (uS: how high the shade reaches over each metre), every other light from another (uF:
// the sky, and what sunlit sand and stone throw back), the haze from distance (fin). Every fragment comes out finished (tone
// mapped, sRGB). Land axes: Z up. The formulas are the still-picture renderer's (tools/buriedkingdom/dune/rt.c).
export const LIB = `precision highp float;precision highp int;precision highp usampler2D;
uniform float uT,srot;uniform sampler2D uN,uF,ca,cb,gr,td,sky,mA,mH,rel;uniform highp sampler2D uS,uG,uH;uniform usampler2D uK;uniform sampler2D uW;uniform vec4 mapo,mHb;uniform vec3 sun,cam;
const vec3 SUNC=vec3(5.3,4.75,3.95);const vec3 LU=vec3(.35,.5,.15);
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture(uN,(i+f+.5)/256.).r;}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.29+vn(p*4.3+3.)*.16;}
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 grain(vec2 p){return pow(texture(gr,p).rgb,vec3(2.2));}   // r rock, g sand, b blocks
float turf(vec2 p){return pow(texture(td,p).g,2.2);}
bool inmap(vec2 p,float m){return p.x>mapo.x+m&&p.y>mapo.y+m&&p.x<mapo.x+mapo.z-m&&p.y<mapo.y+mapo.w-m;}
// the sun: over the shade of the land and the ruins (r), of the palms (g), and not between a beam's top (b) and underside (a)
float shade(vec3 p,vec3 n){vec2 q=(p.xy+n.xy*1.1-mapo.xy+.5)/mapo.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 1.;vec4 h=textureLod(uS,q,0.);float z=p.z+n.z*.3+.12;float s=smoothstep(h.r-.3,h.r+.4,z);s*=min(1.,smoothstep(h.b-.4,h.b+.3,z)+smoothstep(h.a+.4,h.a-.4,z));float t=smoothstep(h.g-1.2,h.g+.4,z);return s*mix(.18+.6*smoothstep(.46,.60,fb(p.xy*.9+p.z*.4)),1.,t);}
vec3 fill(vec2 p,vec3 n){vec2 q=(p-mapo.xy+1.)/mapo.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return mix(vec3(.78,.66,.55),vec3(.58,.68,.88),.5+.5*n.z);vec3 c=textureLod(uF,vec2(q.x,q.y),0.).rgb*1.6;return c*c;}
vec3 skyc(vec3 d){float u=fract(atan(d.x,d.y)/6.2831853+srot),w=min(acos(clamp(d.z,-1.,1.))/3.14159265*2.,.998);vec3 c=lin(textureLod(sky,vec2(u,1.-w),0.).rgb)*2.6;c*=vec3(1.75,1.95,1.95);float hz=exp(-max(0.,d.z)*13.)*1.05;float sd=pow(max(0.,dot(normalize(d.xy+1e-5),normalize(sun.xy))),3.);return mix(c,vec3(1.30,1.48,1.68)+vec3(.45,.32,.12)*sd,min(1.,hz*.85));}
`;
export const FIN = `in vec3 vP;in vec3 vN;in vec4 vE;out vec4 oC;
vec3 tone(vec3 x){x*=.29;x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);x=pow(x,vec3(1./2.2));float g=dot(x,vec3(.3,.6,.1));return clamp(g+(x-g)*1.14,0.,1.);}
vec4 fin(vec3 c,float a){if(isnan(c.r+c.g+c.b))c=vec3(.8);vec3 d=vP-cam;float L=max(length(d),.01);d/=L;float f=1.-exp(-L/8200.*exp(-max(0.,cam.z+d.z*L*.5-60.)/600.));vec3 h=skyc(vec3(d.xy,.015))*.92;return vec4(tone(mix(c,h,f*.92)),a);}
`;
export const V0 = `out vec3 vP;out vec3 vN;out vec4 vE;in vec4 aE;void main(){vP=position;vN=normal;vE=aE;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
// limestone: level beds, joints, scans laid on from the sides and from above
const STONE = `
vec3 limest(vec3 p,vec3 n,float fp,out vec3 bn){float al=abs(n.x)>abs(n.y)?p.y:p.x;float w=smoothstep(.35,.65,1.-n.z);
 float C=grain(p.xy/9.).r;float jn=smoothstep(.03,0.,abs(fb(p.xy*.07+5.)-.5));vec3 top=vec3(.86,.80,.68)*(.45+1.35*C)*(.80+.35*fb(p.xy*.12))*(1.-.35*jn);top=mix(top,vec3(.76,.61,.41),smoothstep(.46,.64,fb(p.xy*.10+vec2(2.,7.)))*.75);bn=vec3(0.);if(w<.01)return top*.86;
 vec3 A=lin(texture(ca,vec2(al,p.z+40.)/13.).rgb),B=lin(texture(cb,vec2(al+3.,p.z+11.)/21.).rgb);vec3 c=mix(A,B,smoothstep(.40,.60,fb(vec2(al*.035+3.,p.z*.05))));float g=dot(c,LU);vec3 wall=pow(mix(vec3(g),c,.42),vec3(.72));float d=dot(lin(texture(ca,vec2(al,p.z)/3.1).rgb),LU);wall*=mix(1.,.80+.42*d,smoothstep(.05,.012,fp));
 float zz=p.z+2.8*(fb(p.xy*.013)-.5);float b=floor(zz/2.3),hb=h1(vec2(b,5.)),hb2=h1(vec2(b,9.)),th=fract(zz/2.3);vec3 bed=mix(vec3(1.02,.93,.80),vec3(1.10,1.06,.98),hb);bed=mix(bed,vec3(.92,.74,.54),smoothstep(.74,.86,hb2)*.8);bed=mix(bed,vec3(.70,.62,.55),smoothstep(.93,.96,h1(vec2(b,21.)))*.7);wall*=bed;float ff=smoothstep(1.6,.4,fp);wall*=1.-ff*(.34*smoothstep(.10,.0,th)+.10*smoothstep(.5,.45,abs(fract(zz*1.7)-.5)));
 float st=smoothstep(.58,.80,fb(vec2(al*.33,p.z*.03)))*smoothstep(.4,.65,fb(vec2(al*.05+9.,p.z*.05)));wall=mix(wall,wall*vec3(.56,.44,.35),st*.75);
 bn=vec3((g-.45)*1.2*w,(d-.4)*.3*w,0.);return mix(top,wall,w)*.86;}
vec3 blocks(vec3 p,vec3 n,float fp,vec2 bs,vec3 tint,out float bmp){float al=abs(n.x)>abs(n.y)?p.y:p.x;vec2 u=vec2(al,p.z);if(n.z>.7){u=p.xy;bs=vec2(4.4,3.1);}float r=floor(u.y/bs.y),uu=u.x/bs.x+.5*mod(r,2.)+.23*h1(vec2(r,3.)),c=floor(uu);vec2 f=abs(vec2(fract(uu),fract(u.y/bs.y))-.5)*bs;float e=max(f.x-(bs.x*.5-.09),f.y-(bs.y*.5-.07));float j=smoothstep(-.06-fp,.05+fp,e)*(1.-smoothstep(.10,.6,fp));float h=h1(vec2(r*7.+c,c*3.+1.));float g=grain(u/3.7).b,q=grain(u/5.3).r;vec3 col=tint*(.50+.85*g)*(.72+.7*q)*(.80+.34*h)*(.85+.3*fb(u*.09));bmp=(1.-j)*.7+.3*g;return col*(1.-.52*j);}
`;
// the ground: sand, rock, masonry, crops, the quarry's sawn stone, and what is mown. The slope is read from a map, not the mesh
export const ground = far => STONE + `void main(){vec3 p=vP;float dist=length(cam-p),fp=dist*.0016;vec3 n;int k;${far ? 'n=normalize(vN);if(n.z<0.)n=-n;k=int(vE.x+.5);if(vE.y>.5)discard;' : `
 vec2 gq=(p.xy-mapo.xy+.5)/mapo.zw;n=texture(uG,gq).xyz;n.z=sqrt(max(.0004,1.-dot(n.xy,n.xy)));n=normalize(n);vec3 gn=normalize(cross(dFdx(p),dFdy(p)));if(gn.z<0.)gn=-gn;vec2 wd=texture(uW,(p.xy-mapo.xy+1.)/mapo.zw).rg*2.-1.;bool wall=gn.z<.6&&dot(wd,wd)>.04;if(wall){wd=normalize(wd);float gz=min(gn.z,.45);n=vec3(wd*sqrt(1.-gz*gz),gz);}   // a wall: the way it looks is read wide, its steepness off the face drawn
 vec2 jt=1.2*vec2(vn(p.xy*1.3)-.5,vn(p.xy*1.3+vec2(40.,0.))-.5);ivec2 im=ivec2(mapo.zw)-1;k=int(texelFetch(uK,clamp(ivec2(p.xy+jt-mapo.xy+.5),ivec2(0),im),0).r);if(k==2||k>3)k=int(texelFetch(uK,clamp(ivec2(p.xy-mapo.xy+.5),ivec2(0),im),0).r);
 bool lip=!wall&&dot(wd,wd)>.04&&n.z<.86;if(lip)wd=normalize(wd);if(wall||lip||n.z<.66&&(k==0||k==3||k==6)){vec2 o=wall||lip?wd:normalize(n.xy);int kk=k;for(int i=0;i<5;i++){float a=float(i)*-1.9+1.;int e=int(texelFetch(uK,clamp(ivec2(p.xy+o*a-mapo.xy+.5),ivec2(0),im),0).r);if(e==2||e==4||e==5){kk=e;break;}if(e==1)kk=1;}k=kk;}   // a wall is made of what stands behind it
`}
 vec2 q=p.xy;float sl=1.-n.z;vec3 bn=vec3(0.),c;${far ? 'if(k!=3)k=(sl>.20||(k==1&&vn(q*.013)>.45))?1:0;if((q.x>40.&&q.x<230.||q.x<-160.&&q.x>-420.)&&p.z<8.)k=3;' : ''}
 float n1=fb(q*.02),n2=fb(q*.31);vec3 sand=mix(vec3(.80,.555,.300),vec3(.90,.690,.425),n1);sand=mix(sand,vec3(.88,.75,.55),smoothstep(.5,.72,fb(q*.007+vec2(4.,0.)))*.6);float sg=grain(q/7.3).g;sand*=(.90+.18*n2)*(.80+.42*sg)*.85;
 {float wa=q.x+5.5*fb(q*vec2(.045,.022))+1.2*vn(q*vec2(.22,.13));float f1=1.-smoothstep(.02,.07,fp),f2=1.-smoothstep(.5,2.2,fp),st=smoothstep(.42,.25,sl);float a=sin(wa*14.96),b=sin((wa+3.*fb(q*.02))*.9666);float rp=(.19*a*f1*smoothstep(.25,.6,fb(q*.06+vec2(0.,3.))+.15)+.085*b*f2)*st;bn=vec3(-rp,.25*rp,0.);sand*=1.+.09*a*f1*st;
 if(sl>.09&&n.x>.2){float av=fb(vec2(q.y*.33+p.z*.02,p.z*.035));sand*=.92+.16*av;bn=vec3(0.,bn.y+(av-.5)*.22*(1.-smoothstep(.5,2.,fp)),0.);}}
 c=sand;float gw=0.;
 if(k==1){vec3 b2;vec3 L=limest(p,n,fp,b2);float s=smoothstep(.10,.24,sl+.16*(n2-.5));c=mix(sand,L,mix(.62,1.,s));bn=vec3(b2.x*abs(n.y)*.8,-b2.x*abs(n.x)*.8,b2.y);}
 else if(k==2||k==5){float bp;vec3 tint=k==5?vec3(1.02,.985,.90):vec3(.93,.78,.565);c=blocks(p,n,fp,k==5?vec2(3.2,1.6):vec2(2.3,1.45),tint,bp);if(k==5)c=mix(c,vec3(.86,.82,.73),.55);
  else if(n.z<.75&&n.z>.4){float cs=fract(p.z/1.7),ff=1.-smoothstep(.25,1.1,fp);float tr=smoothstep(.40,.46,cs)*(1.-smoothstep(.94,1.,cs));n=normalize(mix(n,mix(vec3(normalize(n.xy)*.97,.24),vec3(n.xy*.12,1.),tr),ff*.85));c*=mix(1.,.80+.24*tr,ff);}   // the pyramids' steps
  if(n.z>.75&&sl<.25){float d=smoothstep(.38,.58,fb(q*.13)+.12*(n2-.5));c=mix(c,sand,d*.88);}bn=vec3(0.,0.,(bp-.6)*.4);}
 else if(k==4){if(sl<.25){float s=q.x*.9-q.y*.4359,t=q.x*.4359+q.y*.9;float gx=abs(fract(s/4.2)-.5)*4.2,gy=abs(fract(t/6.3+.5*mod(floor(s/4.2),2.))-.5)*6.3;float tr=max(smoothstep(1.92-fp,2.0+fp,gx),smoothstep(2.97-fp,3.05+fp,gy))*(1.-smoothstep(.3,1.2,fp));c=vec3(.93,.885,.785)*(.55+.95*grain(q/8.).r)*(.88+.2*h1(vec2(floor(s/4.2),floor(t/6.3))))*(1.-.42*tr);c=mix(c,sand,smoothstep(.44,.62,fb(q*.10+vec2(3.,0.))+.15*(n2-.5))*.85);}
  else{float al=abs(n.x)>abs(n.y)?q.y:q.x;float ct=fract(p.z/2.6),far1=1.-smoothstep(.1,.4,fp);float gc=dot(lin(texture(cb,vec2(al,p.z)/14.).rgb),LU);c=vec3(.96,.90,.78)*(.62+.55*gc)*(1.-.38*smoothstep(.09,.0,ct)*(1.-smoothstep(.3,1.2,fp)));float tm=fract((al*.55+p.z)*1.35);c*=1.-.13*smoothstep(.35,.0,tm)*far1;float r=floor(p.z/2.6);c*=.86+.22*h1(vec2(floor(al/6.+.4*h1(vec2(r,4.))),r));c=mix(c,c*vec3(.72,.55,.40),smoothstep(.55,.8,fb(vec2(al*.21,p.z*.02)))*.7);bn=vec3(0.,0.,(tm-.5)*.3*far1);}}
 else if(k==3){vec2 U=vec2(q.x*.9928+q.y*.1197,-q.x*.1197+q.y*.9928);float a=floor(U.x/23.),od=.5*mod(a,2.),b=floor(U.y/31.+od);float h=h1(vec2(a*3.+1.,b*7.+2.));float e=max(abs(fract(U.x/23.)-.5)*23.,abs(fract(U.y/31.+od)-.5)*31.-4.);c=h<.55?vec3(.105,.185,.045):h<.8?vec3(.17,.225,.06):vec3(.47,.40,.16);c*=(.45+1.1*turf(q/2.9))*(.8+.4*n2)*mix(1.,.72+.4*smoothstep(.3,.7,abs(fract(U.x/1.6)-.5)*2.),1.-smoothstep(.2,.9,fp));c=mix(c,vec3(.33,.25,.15),smoothstep(10.7,11.2,e)*.8);}
 else if(k==6){c=mix(vec3(.83,.70,.50)*(.6+.8*grain(q/6.).r),sand,smoothstep(.35,.6,fb(q*.12)));}
${far ? '' : ` vec2 hq=(q-mHb.xy+.25)/mHb.zw;vec3 mm=hq.x>.004&&hq.y>.004&&hq.x<.996&&hq.y<.996?texture(mH,hq).rgb:inmap(q,3.)?texture(mA,(q-mapo.xy+1.)/mapo.zw).rgb:vec3(0.);mm=(mm-.5)*16.;gw=smoothstep(-6.,0.,max(mm.r,mm.g));float fF=mm.r,fG=mm.g,fB=mm.b;
 if(max(max(fF,fG),fB)>-7.9){float nr=smoothstep(55.,7.,dist),tA=turf(q/1.7),tB=turf(q/.43+.3),tC=turf(q/9.1);float bl=mix(1.,.30+tB*1.4,nr)*mix(1.,.62+tA*.76,smoothstep(130.,20.,dist))*(.86+.28*tC);
  vec3 rough=mix(vec3(.165,.215,.055),vec3(.335,.300,.115),smoothstep(.38,.66,fb(q*.17+5.)))*(.42+1.15*tA)*(.8+.4*n2)*mix(1.,.55+tB*.9,nr);
  float mw=smoothstep(-.12,.12,sin((q.x*.86+q.y*.5)*.50671)),mw2=smoothstep(-.1,.1,sin((q.x*-.7+q.y*.72)*.50671));vec3 fair=mix(vec3(.092,.175,.036),vec3(.132,.226,.050),mw)*mix(.95,1.05,mw2)*bl*(.9+.2*n2);vec3 grn=mix(vec3(.155,.275,.070),vec3(.178,.305,.080),smoothstep(-.1,.1,sin(q.x*2.0944)))*(.93+.14*tA)*mix(1.,.62+tB*.76,nr);
  float hard=(k==2||k==4||k==6)?1.:0.,ed=mix(6.2,1.6,hard);float tE=max(fF,fG)+ed+(hard>.5?1.4:5.5)*(fb(q*.33)-.5)*2.+.9*(vn(q*3.)-.5);float w=smoothstep(-.8,.8,tE)*(1.-smoothstep(.42,.62,sl));c=mix(c,rough,w);
  float aa=max(fwidth(q.x)+fwidth(q.y),.05)*.6,ste=1.-smoothstep(.46,.60,sl);float cut=smoothstep(-aa,aa,fF)*ste;c=mix(c,fair,cut);c=mix(c,fair*1.12,smoothstep(-aa,aa,fG+2.6)*ste);float g=smoothstep(-aa,aa,fG);c=mix(c,grn,g);
  float bk=smoothstep(-aa,aa,fB);vec3 bs=vec3(.93,.80,.585)*(.92+.12*fb(q*2.2));c=mix(c,vec3(.05,.075,.02),smoothstep(-.55,-.08,fB)*(1.-bk)*.75*w);c=mix(c,bs,bk);float al=max(w,cut);bn*=1.-al;bn.xy+=(vec2(tB,tA)-.4)*.5*nr*al*(1.-g*.7);if(bk>.5)bn=vec3(.10*sin(q.x*9.+q.y*5.+2.*n2)*nr,0.,0.);}`}
 vec3 m=normalize(n+bn);float nl=max(0.,dot(m,sun)),sv=shade(p,n);vec3 F=fill(q+n.xy*1.6,n)*${far ? '1.' : '(1.12+1.15*gw)'};oC=fin(c*.86*(F*(1.+.35*(m.z-n.z))+SUNC*nl*sv),1.);}`;
// the ruins: colour, stone and the light that isn't the sun's come with each corner
export const VR = `in vec4 aC;in vec4 aL;out vec3 vP;out vec3 vN;out vec4 vE;out vec4 vL;void main(){vP=position;vN=normal;vE=aC;vec3 l=aL.rgb*1.6;vL=vec4(l*l,aL.w*1.275);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const ruin = STONE + `in vec4 vL;void main(){vec3 p=vP,n=normalize(vN);float dist=length(cam-p),fp=dist*.0016;vec3 al=vE.rgb;int k=int(vE.a*255.+.5);vec3 c=al,m=n;float tr=0.;
 if(k==1){float bp;c=blocks(p,n,fp,vec2(2.6,1.5),al,bp);}
 else if(k==2){vec3 b2;c=limest(p,n,fp,b2)*al*1.05;m=normalize(n+vec3(b2.x*abs(n.y)*.6,-b2.x*abs(n.x)*.6,b2.y*.6));}
 else if(k==4){float g=grain(vec2(p.x+p.z,p.y+p.z*.5)/4.1).r;c=al*.86*(.5+g)*(.86+.28*fb(vec2(p.x*.3+p.y*.2,p.z*.4)));}
 else if(k==5){float u=(abs(n.x)*p.y+abs(n.y)*p.x)*1.18;vec3 r=texture(rel,vec2(u,p.z)/26.).rgb;float g=grain(vec2(u,p.z)/5.1).r;vec3 b2;vec3 b=limest(p,n,fp,b2)*al*1.12;b=mix(b,vec3(1.06,.99,.86)*dot(b,LU),.55);c=b*(1.-.5*(1.-r.x));vec3 pt=r.y<.33?vec3(.62,.24,.12):r.y<.66?vec3(.20,.40,.46):vec3(.72,.52,.18);c=mix(c,pt*(.5+g),r.z*.62*smoothstep(.33,.60,fb(vec2(u*.12,p.z*.12))));}
 else if(k==6){c=al*(.75+.5*vn(p.xz*2.));tr=.25;}
 float nl=dot(m,sun);nl=nl>0.?nl:-nl*tr;float sv=vL.w>1.1?shade(p+vec3(n.xy*.7,0.),n):smoothstep(.1,.9,vL.w);oC=fin(c*(vL.rgb+SUNC*nl*sv),1.);}`;
export const water = `void main(){vec3 p=vP;vec3 d=normalize(p-cam);float dist=length(p-cam);vec2 q=p.xy;float k=.05*smoothstep(500.,30.,dist)+.012;vec2 f=q*.35+vec2(uT*.06,uT*.11);float a=fb(f);vec3 n=normalize(vec3((a-fb(f+vec2(.3,0.)))*k*22.,(a-fb(f+vec2(0.,.3)))*k*22.,1.));vec3 r=reflect(d,n);r.z=abs(r.z)+.01;r=normalize(r);
 bool hit=false;float t=2.,H=0.;vec3 h;for(int i=0;i<STEPS;i++){h=p+r*t;vec2 e=(h.xy-mapo.xy)/2.;if(e.x<0.||e.y<0.||e.x>=mapo.z/2.||e.y>=mapo.w/2.)break;H=texelFetch(uH,ivec2(e),0).r;if(H>h.z){hit=true;break;}t=t*GROW+.6;if(h.z>130.)break;}
 vec3 rc=skyc(r);if(hit){int g=int(texelFetch(uK,ivec2(h.xy-mapo.xy),0).r);rc=(g==3?vec3(.13,.19,.05):vec3(.66,.52,.34))*(vec3(.6,.62,.7)+SUNC*.45);rc=mix(rc,vec3(1.3,1.45,1.6),1.-exp(-t/8200.));}
 float fr=.025+.975*pow(1.-clamp(-dot(d,n),0.,1.),5.);float dep=5.;if(inmap(q,3.))dep=-texelFetch(uH,ivec2((q-mapo.xy)/2.),0).g;vec3 c=mix(mix(vec3(.18,.20,.13),vec3(.030,.105,.105),smoothstep(0.,2.6,dep))*1.6,rc,fr);oC=fin(c,1.);}`;
// things drawn many times: aP place and turn, aQ sizes, kind, chance
export const VI = `in vec4 aP;in vec4 aQ;in vec3 aC;out vec3 vP;out vec3 vN;out vec4 vE;out vec3 vC;void main(){float c=cos(aP.w),s=sin(aP.w);vec3 q=position*vec3(aQ.x,aQ.x,aQ.y);vP=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z)+aP.xyz;vN=vec3(normal.x*c-normal.y*s,normal.x*s+normal.y*c,normal.z);vE=vec4(aQ.zw,position.z,0.);vC=aC;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
// a palm: aT.x how far up the trunk a corner hangs from, aT.y the frond's own light; the crown keeps its size whatever the height
export const VPALM = `uniform float uT;in vec4 aP;in vec4 aQ;in vec3 aC;in vec2 aT;out vec3 vP;out vec3 vN;out vec4 vE;out vec3 vC;out vec2 vU;void main(){float c=cos(aP.w),s=sin(aP.w),b=aT.x*aT.x*aQ.x*(.05+.16*aQ.w);vec3 q=vec3(position.xy*aQ.y+vec2(b,0.),position.z*aQ.y+aT.x*aQ.x);q.xy+=vec2(sin(uT*1.3+aP.x),cos(uT*1.1+aP.y))*.05*(uv.x>0.?uv.x:0.);vP=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z)+aP.xyz;vN=vec3(normal.x*c-normal.y*s,normal.x*s+normal.y*c,normal.z);vE=vec4(aQ.zw,aT.y,0.);vC=aC;vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const palm = `in vec3 vC;in vec2 vU;void main(){vec3 p=vP,n=normalize(vN);if(vU.x>=0.){float d=length(p-cam),e=abs(vU.y);if(e>.1&&d<90.&&fract(vU.x*17.-e*1.6)<.34*min(1.,(90.-d)/40.))discard;if(e>1.05-vU.x*vU.x*.75)discard;}float w=dot(n,sun);w=w>0.?w:-w*.6;vec3 c=vC*(.75+.5*vE.y);if(vU.x<0.)c*=.75+.35*smoothstep(.2,.5,abs(fract(p.z*2.6)-.5)*2.);oC=fin(c*(fill(p.xy,vec3(0.,0.,1.))*(.5+.5*vE.z)+SUNC*w*mix(.25,1.,vE.z)*(vU.x<0.?.55:1.)),1.);}`;
export const leafy = `in vec3 vC;void main(){vec3 p=vP,n=normalize(vN);float w=dot(n,sun);w=w>0.?w:-w*.55;vec3 c=vC*(.78+.44*vE.y);oC=fin(c*(fill(p.xy,vec3(0.,0.,1.))*(.55+.45*vE.z)+SUNC*w*shade(p,vec3(0.,0.,1.))),1.);}`;
export const lump = STONE + `in vec3 vC;void main(){vec3 p=vP,n=normalize(cross(dFdx(p),dFdy(p)));if(dot(n,cam-p)<0.)n=-n;float g=grain(vec2(p.x+p.z,p.y+p.z*.5)/4.1).r;vec3 t=vE.x>1.5?vec3(.46,.33,.19):vE.x>.5?vec3(.93,.88,.78):vec3(.88,.75,.55);vec3 c=t*(.5+g)*(.8+.35*vE.y);oC=fin(c*(fill(p.xy+n.xy*.8,n)*(.6+.4*clamp(n.z+.6,0.,1.))+SUNC*max(0.,dot(n,sun))*shade(p,n)),1.);}`;
export const dome = `void main(){vec3 d=normalize(vN);oC=vec4(tone(d.z>0.?skyc(d):skyc(vec3(d.xy,0.))),1.);}`;
