// Halcyon Ring's shaders (drawn by ring-world.js; global THREE). Everything is lit here, not by Three's lights: the sun from a
// map worked out ahead of time (uS: how high the shade reaches over each metre), every other light from another (uF), the
// roof's and the wall's ribs by formula. Every fragment comes out finished (tone mapped, sRGB). Positions (vP) are on the
// ring as the hole sees it, climbing away from its back tee (uYb); flat() puts one back on the floor laid flat, which is how
// the maps and the light are kept. The formulas are the still-picture renderer's (tools/halcyon/rt.c).
export const LIB = `precision highp float;precision highp int;precision highp usampler2D;
uniform float uT,uYb;uniform sampler2D uN,uF,td,sky,earth,flo,mA,mH;uniform highp sampler2D uS,uG;uniform usampler2D uK;uniform sampler2D uW,leaf,lip;uniform vec4 mapo,mHb;uniform vec3 sun,cam,eD,eA,eB;uniform float eR,camA;
const float RR=5000.;const vec3 SUNC=vec3(5.2,4.75,4.15);
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(uN,(i+f+.5)/256.,0.).r;}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.29+vn(p*4.3+3.)*.16;}
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float turf(vec2 p){return pow(texture(td,p).g,2.2);}
bool inmap(vec2 p,float m){return p.x>mapo.x+m&&p.y>mapo.y+m&&p.x<mapo.x+mapo.z-m&&p.y<mapo.y+mapo.w-m;}
vec3 amb(vec3 n){return mix(vec3(.34,.38,.32),vec3(.60,.76,1.02),.5+.5*n.z);}
vec3 flat_(vec3 p){float d=p.y-uYb;return vec3(p.xy,p.z-d*d/(RR+sqrt(max(1.,RR*RR-d*d))));}
float alt(vec3 p){return RR-length(vec2(p.y-uYb,RR-p.z));}
// a line of half width hw seen across fw metres a pixel
float ln(float d,float hw,float fw){return clamp((hw-d)/fw+.5,0.,1.)*min(1.,2.*hw/fw);}
float rp(float s,float p){return abs(fract(s/p+.5)-.5)*p;}
// the shadow of the ribs: up the sun's line to the east wall, or to the roof's flat panels
float ribs(vec3 p){float t=(450.-p.x)/sun.x,s;if(p.z+sun.z*t<320.)s=p.y+sun.y*t;else{s=1e4;for(int i=0;i<5;i++){vec4 f=i==0?vec4(-450.,320.,.6714,-310.):i==1?vec4(-310.,414.,.2,-130.):i==2?vec4(-130.,450.,0.,130.):i==3?vec4(130.,450.,-.2,310.):vec4(310.,414.,-.6714,450.);float q=(f.y+f.z*(p.x-f.x)-p.z)/(sun.z-f.z*sun.x),x=p.x+sun.x*q;if(q>0.&&x>=f.x&&x<=f.w){s=p.y+sun.y*q;break;}}}return 1.-.86*smoothstep(6.4,2.2,rp(s,120.));}
float shade(vec3 p,vec3 n,float leaf){vec2 q=(p.xy+n.xy*1.1-mapo.xy+.5)/mapo.zw;float r=ribs(p);if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return r;vec4 h=textureLod(uS,q,0.);float z=p.z+n.z*.3+.12;float s=smoothstep(h.r-.3,h.r+.4,z);s*=min(1.,smoothstep(h.b-.4,h.b+.3,z)+smoothstep(h.a+.4,h.a-.4,z));float t=smoothstep(h.g-1.2,h.g+.4,z);return r*s*mix(1.,mix(.12+.62*smoothstep(.46,.60,fb(p.xy*.9+p.z*.4)),1.,t),leaf);}
vec3 fill(vec2 p,vec3 n){vec2 q=(p-mapo.xy+1.)/mapo.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return amb(n)*.8;vec3 c=textureLod(uF,q,0.).rgb*1.6;return c*c;}
// ---- space
vec3 stars(vec3 d,float pa){vec3 a=abs(d);float f,m;vec2 u;if(a.x>=a.y&&a.x>=a.z){f=d.x>0.?1.:0.;m=a.x;u=d.yz/m;}else if(a.y>=a.z){f=d.y>0.?3.:2.;m=a.y;u=d.xz/m;}else{f=d.z>0.?5.:4.;m=a.z;u=d.xy/m;}
 vec3 c=vec3(0.);for(int L=0;L<2;L++){float n=L==1?46.:120.,s0=L==1?.0011:.00055;vec2 x=(u+1.)*n,i=floor(x);vec2 k=i+vec2(f*131.+float(L)*17.,f*57.);float e=h1(k+.7);vec2 o=(x-i-.2-.6*vec2(h1(k),h1(k+31.3)))/n;float r=dot(o,o),sz=max(s0,pa*.75);float br=(L==1?smoothstep(.80,1.,e)*2.2:smoothstep(.62,1.,e)*.55)*min(1.,s0*1.6/sz);c+=mix(vec3(1.,.86,.70),vec3(.72,.84,1.05),h1(k+7.7))*br*exp(-r/(sz*sz)*1.2)*1.7;}return c;}
vec3 space(vec3 d,float pa){vec2 u=vec2(fract(atan(d.y,d.x)/6.2831853),asin(clamp(d.z,-1.,1.))/3.14159265+.5);vec3 c=textureLod(sky,u,0.).rgb;c=c*c*.5;
 float k=dot(d,eD),r=sqrt(max(0.,1.-k*k))/eR;if(k>0.&&r<1.6){vec2 q=vec2(dot(d,eA),dot(d,eB))/eR;float w=max(.003,fwidth(q.x)+fwidth(q.y));vec3 g=textureLod(earth,q*min(1.,.99/max(r,.01))*.5+.5,0.).rgb;g=g*g*2.2;vec3 t=normalize(d-eD*k);float lt=smoothstep(-.5,.7,dot(t,normalize(vec3(.60,-.62,.52))));vec3 o=c+(pa>1.?vec3(0.):stars(d,pa))+vec3(.24,.48,1.05)*(exp(-(r-1.)*26.)+.35*exp(-(r-1.)*7.))*lt*.8;return mix(g,o,smoothstep(1.-w,1.+w,r));}
 return pa>1.?c:c+stars(d,pa);}
const vec3 HZ=vec3(.60,.80,1.12);
// what a ray that leaves the garden sees: space through the air inside
vec3 beyond(vec3 o,float a0,vec3 d,float pa){float L=d.z>1e-4?min(max(560.-a0,0.)/max(d.z,.02),14000.):1200.;if(abs(d.x)>1e-5){float t=((d.x>0.?450.:-450.)-o.x)/d.x;if(t>0.&&alt(o+d*t)<330.)L=min(L,t);}float f=1.-exp(-L/5200.);vec3 g=mix(vec3(.10,.22,.52),vec3(.40,.62,1.02),exp(-max(d.z,0.)*4.5));vec3 c=space(d,pa);float sd=dot(d,sun);c+=vec3(1.6,1.35,1.05)*(.9*pow(max(sd,0.),420.)+.25*pow(max(sd,0.),60.));if(sd>.99985)c+=5.;return c*(1.-f*.75)+g*f;}
`;
export const FIN = `in vec3 vP;in vec3 vN;in vec4 vE;out vec4 oC;
vec3 tone(vec3 x){x*=.37;x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);x=pow(x,vec3(1./2.2));float g=dot(x,vec3(.3,.6,.1));return clamp(g+(x-g)*1.10,0.,1.);}
vec3 air(vec3 c,vec3 p){vec3 d=p-cam;float L=max(length(d),.01);d/=L;float f=1.-exp(-L*exp(-max(0.,camA+alt(p))*.5/420.)/7800.);return mix(c,HZ+vec3(.5,.36,.14)*pow(max(0.,dot(d,sun)),4.),f);}
vec4 fin(vec3 c,float a){if(isnan(c.r+c.g+c.b))c=vec3(.8);return vec4(tone(air(c,vP)),a);}
`;
export const V0 = `out vec3 vP;out vec3 vN;out vec4 vE;in vec4 aE;void main(){vP=position;vN=normal;vE=aE;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
// white panels, in 6 by 3.2 m sheets
const PANEL = `vec3 panel(vec3 p,vec3 n,float fp){float u=abs(n.x)>abs(n.y)?p.y:p.x,w=p.z;if(n.z>.7){u=p.x;w=p.y;}float g=fb(vec2(u,w)*.4)*.10+fb(vec2(u,w)*.05+3.)*.12;vec3 c=vec3(.76,.765,.77)*(.88+g);float fa=1.-smoothstep(.06,.5,fp),a=abs(fract(u/6.)-.5)*6.,b=abs(fract(w/3.2)-.5)*3.2;c*=1.-.35*max(smoothstep(2.95,2.985,a),smoothstep(1.55,1.585,b))*fa;return c*(1.-.10*smoothstep(.5,.8,fb(vec2(u*.9,w*.10)))*(n.z<.5?1.:0.));}
`;
// the chasm's decks: a shadowed gallery with warm light under each edge, and ivy
const GALLERY = `void gallery(vec3 p,float u,inout vec3 c,inout vec3 e){float b=fract((p.z+1.)/10.),gal=smoothstep(.14,.17,b)*smoothstep(.62,.59,b),mu=smoothstep(1.38,1.45,abs(fract(u/3.)-.5)*3.);c=mix(c,mix(vec3(.10,.125,.15),vec3(.62,.63,.64),mu),gal);float pane=h1(vec2(floor(u/3.),floor((p.z+1.)/10.)));e=vec3(1.25,.80,.40)*gal*(1.-mu)*(pane>.62?.55+.5*pane:.03)*smoothstep(.62,.40,b);
 float iv=smoothstep(.50,.66,fb(vec2(u*.16,p.z*.035))+.10*(vn(vec2(u*1.7,p.z*1.1))-.5))*smoothstep(-30.,-6.,p.z);c=mix(c,vec3(.075,.15,.035)*(.5+1.2*vn(vec2(u*3.,p.z*2.4))),iv*.92);e*=1.-iv;}
`;
// the ground: parkland, wood floor, flowers, white decks and galleries, glass over the stars, the lake, and what is mown
export const ground = deck => PANEL + GALLERY + `vec3 flower(vec2 q,float fp){float a=fb(q*.07+vec2(3.,0.)),n=vn(q*3.1),m=vn(q*7.7+vec2(3.,0.));vec3 g=vec3(.07,.13,.035)*(.6+.9*m),c=a<.42?vec3(.50,.36,.72):a<.54?vec3(.86,.84,.80):a<.64?vec3(.82,.42,.50):vec3(.90,.66,.22);return mix(g,c*.75,mix(smoothstep(.42,.62,n),.5,smoothstep(.1,.6,fp))*.72);}
void main(){vec3 p=flat_(vP),d=vP-cam;float dist=length(d);d/=dist;float fp=dist*.0016;vec3 n,e=vec3(0.);int k=0;vec2 q=p.xy;bool wall=false,kerb=false;${deck ? 'n=normalize(vN);' : `
 vec2 gq=(q-mapo.xy+.5)/mapo.zw;n=texture(uG,gq).xyz;n.z=sqrt(max(.0004,1.-dot(n.xy,n.xy)));n=normalize(n);vec3 gn=normalize(cross(dFdx(p),dFdy(p)));if(gn.z<0.)gn=-gn;vec2 wd=texture(uW,(q-mapo.xy+1.)/mapo.zw).rg*2.-1.;wall=gn.z<.6&&dot(wd,wd)>.04;ivec2 im=ivec2(mapo.zw)-1;int sd=int(vE.x+.5);vec2 lg=texture(lip,gq).rg;float lw=lg.r*16.-8.;kerb=lg.g>.9&&lw>-.55&&lw<.3&&sd!=2;if(sd>0){float w=lw;if(sd==1?w>.02:w<-.02)discard;n=normalize(vN);wall=false;}
 vec2 jt=2.4*vec2(vn(q*.9)-.5,vn(q*.9+vec2(40.,0.))-.5);k=int(texelFetch(uK,clamp(ivec2(q-mapo.xy+.5),ivec2(0),im),0).r);if(k==0||k==5){int j=int(texelFetch(uK,clamp(ivec2(q+jt-mapo.xy+.5),ivec2(0),im),0).r);if(j==0||j==5)k=j;}
 if(sd>0){int j=int(vE.y+.5);k=j;}
 if((k==0||k==6)&&p.z<-9.){vec2 b=abs(vec2(dot(q-vec2(-112.,655.),vec2(.98481,.17365)),dot(q-vec2(-112.,655.),vec2(.17365,-.98481))))-vec2(80.,110.);float e=max(b.x,b.y);if(abs(e)<1.7)k=e>0.?6:0;}   // the Checkerboard's edge, straight (tools/halcyon/spec.py b5)
 if(wall){wd=normalize(wd);float gz=min(gn.z,.3);n=vec3(wd*sqrt(1.-gz*gz),gz);int kk=1;for(int i=0;i<3;i++){int j=int(texelFetch(uK,clamp(ivec2(q-wd*float(i)-mapo.xy+.5),ivec2(0),im),0).r);if(j==4)kk=4;}k=kk;}
 if(k==2||k==7){  // the hull: glass over stars, in a white frame
  vec3 up=vec3(0.,0.,1.);float cs=abs(d.z),f=.035+.965*pow(1.-cs,5.);vec3 r=vec3(d.xy,abs(d.z));vec3 rc=p.z<-3.?mix(vec3(.42,.46,.50),beyond(vP,p.z,r,2.),smoothstep(.10,.55,r.z)):beyond(vP,p.z,r,2.);
  float A=q.x*.8+q.y*.6,B=q.x*.8-q.y*.6,w=fp/max(.2,cs);float k1=max(ln(rp(A,26.),.26,w),ln(rp(B,26.),.26,w));
  vec3 fm=vec3(.80,.82,.84)*(SUNC*sun.z*shade(p+vec3(0.,0.,.1),up,1.)+amb(up)*.55);vec3 c=mix(space(d,dist*0.+.0016)*1.7*(1.-f)+rc*f,fm,k1);oC=fin(c,1.);return;}
 if(k==3){float kk=.045*smoothstep(260.,20.,dist)+.0025;vec2 g=q*.35+vec2(uT*.05,uT*.09);float a=fb(g);vec3 m=normalize(vec3((a-fb(g+vec2(.3,0.)))*kk*20.,(a-fb(g+vec2(0.,.3)))*kk*20.,1.));vec3 r=reflect(d,m);r.z=abs(r.z)+.01;r=normalize(r);vec3 rc=mix(vec3(.05,.09,.04),beyond(vP,p.z,r,2.),smoothstep(.02,.10,r.z+.03*(vn(q*.05+r.xy*9.)-.5)));float f=.025+.975*pow(1.-clamp(-dot(d,m),0.,1.),5.);oC=fin(mix(vec3(.045,.17,.21)*(.8+.7*shade(p,vec3(0.,0.,1.),1.)),rc,f),1.);return;}`}
 float sl=1.-n.z,nr=smoothstep(55.,7.,dist),n2=fb(q*.31),tA=turf(q/1.7),tB=turf(q/.43+.3),tC=turf(q/9.1);vec3 bn=vec3(0.),c;bool steep=wall||sl>.45;
 if(k==1||(steep&&k!=4)){c=panel(p,n,fp);if(steep&&p.z<-1.2)gallery(p,abs(n.x)>abs(n.y)?q.y:q.x,c,e);}
 else if(k==4){c=flower(q,fp);if(steep)c=vec3(.07,.14,.035)*(.55+1.1*vn(vec2((q.x+q.y)*2.6,p.z*2.6)));bn=vec3((vn(q*2.6)-.5)*.9,(vn(q*2.6+vec2(9.,0.))-.5)*.9,0.);}
 else if(k==6){float A=q.x/4.8+.004*q.y,a=abs(fract(A)-.5)*4.8,b=abs(fract(q.y/4.8)-.5)*4.8;c=vec3(.76,.75,.72)*(.80+.14*h1(vec2(floor(A),floor(q.y/4.8)))+.12*fb(q*.8))*(1.-.4*smoothstep(2.33,2.37,max(a,b))*(1.-smoothstep(.1,.6,fp)));}
 else{vec3 ga=mix(vec3(.085,.150,.040),vec3(.150,.200,.060),smoothstep(.36,.64,fb(q*.045+vec2(5.,0.))));ga=mix(ga,vec3(.30,.27,.10),smoothstep(.56,.74,fb(q*.021+vec2(15.,3.)))*.55);c=ga*(.42+1.15*tA)*(.78+.44*n2)*mix(1.,.55+tB*.9,nr);c=mix(c,vec3(.75,.72,.62),smoothstep(.74,.84,vn(q*7.3))*smoothstep(.54,.66,fb(q*.03+vec2(50.,0.)))*(1.-smoothstep(.015,.05,fp))*.12);if(k==5)c=mix(c,vec3(.075,.095,.035)*(.5+1.1*tA),.85);bn=vec3((vec2(tB,tA)-.4)*.7*nr,0.);}
 vec2 hq=(q-mHb.xy+.25)/mHb.zw;vec3 mm=hq.x>.004&&hq.y>.004&&hq.x<.996&&hq.y<.996?texture(mH,hq).rgb:inmap(q,3.)?texture(mA,(q-mapo.xy+1.)/mapo.zw).rgb:vec3(0.);mm=(mm-.5)*16.;float fF=mm.r,fG=mm.g,fB=mm.b;
 if(k!=4&&k!=1&&!steep&&max(max(fF,fG),fB)>-7.9){float bl=mix(1.,.30+tB*1.4,nr)*mix(1.,.62+tA*.76,smoothstep(130.,20.,dist))*(.88+.24*tC);vec3 semi=vec3(.115,.200,.046)*bl*(.85+.3*n2);vec2 ab=k==9?vec2(-.52,.85):vec2(.86,.5);
  float mw=smoothstep(-.12,.12,sin(dot(q,ab)*.523598)),mw2=smoothstep(-.1,.1,sin((q.x*-.7+q.y*.72)*.50671));vec3 fair=mix(vec3(.098,.196,.036),vec3(.142,.254,.052),mw)*mix(.96,1.04,mw2)*bl*(.9+.2*n2);if(k==9)fair*=vec3(.74,.80,.86);
  vec3 grn=mix(vec3(.165,.300,.074),vec3(.190,.335,.086),smoothstep(-.1,.1,sin(q.x*2.0944)))*(.93+.14*tA)*mix(1.,.62+tB*.76,nr);float aa=max(fwidth(q.x)+fwidth(q.y),.05)*.6,e1=max(fF+4.,fG+5.)+1.2*(vn(q*.5)-.5);
  if(k==0||k==5)c=mix(c,semi,smoothstep(-.25,.25,e1));c=mix(c,fair,smoothstep(-aa,aa,fF));c=mix(c,fair*1.1,smoothstep(-aa,aa,fG+2.4));float g=smoothstep(-aa,aa,fG);c=mix(c,grn,g);float bk=smoothstep(-aa,aa,fB);vec3 bs=vec3(.80,.78,.73)*(.90+.12*fb(q*2.2));c=mix(c,vec3(.05,.075,.02),smoothstep(-.5,-.08,fB)*(1.-bk)*.7);c=mix(c,bs,bk);bn=vec3((vec2(tB,tA)-.4)*.5*nr*(1.-g*.7),0.);if(bk>.5)bn=vec3(.09*sin(q.x*9.+q.y*5.+2.*n2)*nr,0.,0.);}
 if(kerb){c=vec3(.74,.745,.75)*(.9+.2*n2);bn=vec3(0.);}
 vec3 m=normalize(n+bn);float nl=max(0.,dot(m,sun));oC=fin(c*.90*(${deck ? 'amb(n)*.88' : 'fill(q+n.xy*2.2,n)'}*(1.+.35*(m.z-n.z))+SUNC*nl*shade(p,n,1.))+e,1.);}`;
// what is built: colour, kind and the light that isn't the sun's come with each corner
export const VR = `in vec4 aC;in vec4 aL;out vec3 vP;out vec3 vN;out vec4 vE;out vec4 vL;void main(){vP=position;vN=normal;vE=aC;vec3 l=aL.rgb*1.6;vL=vec4(l*l,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const built = PANEL + GALLERY + `in vec4 vL;void main(){vec3 p=flat_(vP),n=normalize(vN);float fp=length(cam-vP)*.0016;vec3 c=vE.rgb,e=vec3(0.);int k=int(vE.a*255.+.5);
 if(k==1)c*=panel(p,n,fp);else if(k==13)c*=.8;else if(k==11){c*=panel(p,n,fp);if(p.z<-1.2)gallery(p,abs(n.x)>abs(n.y)?p.y:p.x,c,e);}else if(k==12)c=vec3(.07,.14,.035)*(.45+1.3*vn(vec2((p.x+p.y)*3.1,p.z*2.6+p.x)));else if(k==4)c*=.7+.6*vn(vec2(p.x*3.+p.y*2.,p.z*1.2));else if(k==10)e=c*.9;
 else if(k==8&&abs(n.z)<.5){float u=abs(n.x)>abs(n.y)?p.y:p.x,f=fract(p.z/4.),g=abs(fract(u/2.6)-.5)*2.6,w=smoothstep(.16,.18,f)*smoothstep(.86,.84,f)*smoothstep(1.22,1.18,g);c=mix(c,vec3(.09,.13,.17),w);e=vec3(1.2,.82,.45)*w*step(.70,h1(vec2(floor(u/2.6),floor(p.z/4.))))*.6;}
 float nl=max(0.,dot(n,sun));oC=fin(c*(vL.rgb+SUNC*nl*shade(p+vec3(n.xy*.7,0.),n,1.))+e,1.);}`;
// panes of glass standing in the garden: a sheen, more of it at a slant
export const pane = `void main(){vec3 d=normalize(vP-cam),n=normalize(vN);float c=abs(dot(n,d)),f=.13+.87*pow(1.-c,4.);vec3 r=reflect(d,n);vec3 s=vec3(.10,.15,.22)+vec3(.25,.3,.35)*max(0.,r.z)+SUNC*1.2*pow(max(0.,dot(r,sun)),300.);float a=.08+.5*f;oC=vec4(tone(s*(.4+f))*a*1.6,a*.75);}`;
export const fall = `void main(){vec3 p=flat_(vP),n=normalize(vN);float u=abs(n.x)>abs(n.y)?p.y:p.x;float z=p.z+uT*7.*(1.+.2*vn(vec2(u*.7,3.)));float a=smoothstep(.30,.72,fb(vec2(u*1.3+3.,z*.09))*.6+fb(vec2(u*4.1,z*.18))*.45);a=.50+.5*a;vec4 c=fin((SUNC*.22*(.4+.6*shade(p,sun,0.))+vec3(.40,.52,.66))*.95,a);oC=vec4(c.rgb*a,a);}`;
// the rim walls and the roof: glass on white ribs every 120 m. aE: metres along the ring, height or metres across, 0 wall 1 roof, the panel's lean
export const glass = `void main(){float s=vE.x,h=vE.y,fs=max(fwidth(s),1e-3),fh=max(fwidth(h),1e-3);vec3 d=normalize(vP-cam),n=normalize(vN);if(dot(n,d)>0.)n=-n;float k;bool roof=vE.z>.5;
 if(roof){float x=abs(h);k=max(ln(rp(s,120.),2.6,fs),max(ln(rp(s,40.),.22,fs),max(ln(abs(x-130.),.8,fh),max(ln(abs(x-310.),.8,fh),ln(450.-x,2.5,fh)))));}
 else k=max(ln(rp(s,120.),3.4,fs),max(ln(rp(s,40.),.55,fs),max(max(ln(abs(h-108.),.9,fh),ln(abs(h-212.),.9,fh)),max(ln(abs(h-318.),5.,fh),ln(h,1.,fh)))));
 float sd=dot(n,sun);vec3 c=vec3(.84,.85,.86)*(amb(n)*.75+(roof?vec3(.17,.19,.21):vec3(0.))+SUNC*max(0.,sd)*(roof||vP.x<0.?1.:0.));vec4 fr=fin(c,1.);
 vec3 r=reflect(d,normalize(n+vec3(.02*(h1(vec2(floor(s/40.),vE.w+(roof?0.:floor(h/104.))))-.5))));float f=roof?.035+.75*pow(1.-abs(dot(n,d)),4.):.03+.5*pow(1.-abs(d.x),5.);vec3 sh=(roof?vec3(.26,.38,.54):vec3(.16,.24,.36))*f+SUNC*.5*pow(max(0.,dot(r,sun)),900.);
 float a=k+(1.-k)*min(.5,.03+f*.4);oC=vec4(fr.rgb*k+(1.-k)*tone(sh)*.55,a);}`;
// the rest of the ring: its floor as a picture, already lit
export const far = `void main(){vec3 c=texture(flo,vec2(vE.x,vE.y)).rgb;c*=c*4.;oC=fin(c,1.);}`;
export const spoke = `void main(){vec3 n=normalize(vN);float a=vE.x,q=max(ln(rp(a,24.),.5,max(fwidth(a),.001)),0.);oC=fin(vec3(.84,.85,.86)*(1.-.25*q)*(amb(n)*.75+SUNC*max(0.,dot(n,sun))),1.);}`;
// trees: aP place and turn, aQ across, up, chance, how far off; aC colour, aT how open to the sky
export const VT = `in vec4 aP;in vec4 aQ;in vec3 aC;in float aT;out vec2 vU;out vec3 vP;out vec3 vN;out vec4 vE;out vec3 vC;void main(){float c=cos(aP.w),s=sin(aP.w);vec3 q=position*vec3(aQ.x,aQ.x,aQ.y);vP=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z)+aP.xyz;vN=vec3(normal.x*c-normal.y*s,normal.x*s+normal.y*c,normal.z);vU=uv;vE=vec4(aT,aQ.z,position.z,0.);vC=aC*mix(vec3(.80,.86,.8),vec3(1.28,1.12,1.1),aQ.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const tree = `in vec3 vC;in vec2 vU;void main(){float lf=1.;if(vU.x>=0.){vec4 t=texture(leaf,vU);if(t.a<.42)discard;lf=.45+.75*t.r;}vec3 p=flat_(vP),n=normalize(vN);float w=dot(n,sun),t=w>0.?w:-w*.55*step(.5,vE.x);vec3 d=normalize(vP-cam);t+=.18*pow(max(0.,dot(d,sun)),6.)*vE.x;oC=fin(vC*lf*(amb(n)*(.35+.6*vE.x)+SUNC*t*(.35+.65*vE.x)*shade(p,vec3(0.,0.,1.),0.)),1.);}`;
export const dome = `void main(){vec3 d=normalize(vN);float pa=max(length(fwidth(d))*.6,.0004);oC=vec4(tone(beyond(cam,camA,d,pa)),1.);}`;
