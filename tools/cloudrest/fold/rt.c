// Cloudrest's still renderer: a ray tracer over the height map (near .5 m, far 8 m) and a triangle soup (the arch, buildings, pines); also works out light for the game (irr, sunv)
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
typedef struct{float x,y,z;}V;
#define I static inline
I V v(float x,float y,float z){V r={x,y,z};return r;} I V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} I V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);} I V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);} I V had(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
I float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} I V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);} I V nrm(V a){float l=sqrtf(dot(a,a));return mul(a,1.f/(l+1e-12f));}
I float cl(float x,float a,float b){return x<a?a:x>b?b:x;} I float ss(float a,float b,float x){float t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);} I float mixf(float a,float b,float t){return a+(b-a)*t;} I V mix(V a,V b,float t){return add(mul(a,1-t),mul(b,t));} I float fr(float x){return x-floorf(x);}
I uint32_t hs(uint32_t x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;} I float hf(int a,int b){return hs((uint32_t)a*73856093u^(uint32_t)b*19349663u)/4294967296.f;}
static float NT[256][256];
I float vn(float x,float y){float fx=floorf(x),fy=floorf(y);int i=((int)fx)&255,j=((int)fy)&255;float u=x-fx,w=y-fy;u=u*u*(3-2*u);w=w*w*(3-2*w);int i1=(i+1)&255,j1=(j+1)&255;return (NT[j][i]*(1-u)+NT[j][i1]*u)*(1-w)+(NT[j1][i]*(1-u)+NT[j1][i1]*u)*w;}
I float fb(float x,float y){return vn(x,y)*.55f+vn(x*2.1f+7,y*2.1f+7)*.29f+vn(x*4.3f+3,y*4.3f+3)*.16f;}
// ---- height maps ----
typedef struct{float*z;int w,h;float x0,y0,r;int nl;float*m[14];int mw[14],mh[14];}HF;static HF N,F;
static void build(HF*f){int w=f->w-1,h=f->h-1;f->nl=0;while(1){int l=f->nl;f->mw[l]=w;f->mh[l]=h;float*m=f->m[l]=malloc(4L*w*h);
 if(l==0){for(int j=0;j<h;j++)for(int i=0;i<w;i++){float*p=f->z+(long)j*f->w+i;float a=p[0]>p[1]?p[0]:p[1],b=p[f->w]>p[f->w+1]?p[f->w]:p[f->w+1];m[(long)j*w+i]=a>b?a:b;}}
 else{int pw=f->mw[l-1],ph=f->mh[l-1];float*q=f->m[l-1];for(int j=0;j<h;j++)for(int i=0;i<w;i++){float a=-1e9;for(int k=0;k<4;k++){int x=2*i+(k&1),y=2*j+(k>>1);if(x<pw&&y<ph&&q[(long)y*pw+x]>a)a=q[(long)y*pw+x];}m[(long)j*w+i]=a;}}
 f->nl++;if(w<=2||h<=2||f->nl>=13)break;w=(w+1)/2;h=(h+1)/2;}}
I float hz(HF*f,float x,float y){float u=(x-f->x0)/f->r,w=(y-f->y0)/f->r;u=cl(u,0,f->w-1.001f);w=cl(w,0,f->h-1.001f);int i=u,j=w;u-=i;w-=j;float*p=f->z+(long)j*f->w+i;return (p[0]*(1-u)+p[1]*u)*(1-w)+(p[f->w]*(1-u)+p[f->w+1]*u)*w;}
I int inb(HF*f,float x,float y,float m){return x>f->x0+m&&y>f->y0+m&&x<f->x0+(f->w-1)*f->r-m&&y<f->y0+(f->h-1)*f->r-m;}
static float hft(HF*f,V o,V d,float t0,float tm){float X1=f->x0+(f->w-1)*f->r,Y1=f->y0+(f->h-1)*f->r,a=t0,b=tm;
 if(fabsf(d.x)<1e-7f)d.x=1e-7f;if(fabsf(d.y)<1e-7f)d.y=1e-7f;float ix=1/d.x,iy=1/d.y;{float p=(f->x0-o.x)*ix,q=(X1-o.x)*ix;if(p>q){float s=p;p=q;q=s;}if(p>a)a=p;if(q<b)b=q;p=(f->y0-o.y)*iy;q=(Y1-o.y)*iy;if(p>q){float s=p;p=q;q=s;}if(p>a)a=p;if(q<b)b=q;}
 if(a>=b)return -1;int L=f->nl-1;float t=a;int it=0;while(t<b&&it++<6000){float e=1e-4f+t*2e-7f*4,px=o.x+d.x*(t+e),py=o.y+d.y*(t+e),s=f->r*(1<<L);int i=(int)((px-f->x0)/s),j=(int)((py-f->y0)/s);if(i<0||j<0||i>=f->mw[L]||j>=f->mh[L])return -1;
  float tx=((f->x0+(i+(d.x>0))*s)-o.x)*ix,ty=((f->y0+(j+(d.y>0))*s)-o.y)*iy,te=tx<ty?tx:ty;if(te<=t)te=t+e;float te2=te<b?te:b;float z0=o.z+d.z*t,z1=o.z+d.z*te2,zl=z0<z1?z0:z1;
  if(zl>f->m[L][(long)j*f->mw[L]+i]){t=te;if(L<f->nl-1)L++;continue;}
  if(L>0){L--;continue;}
  // leaf
  float p=t,q=te2,fa=o.z+d.z*p-hz(f,o.x+d.x*p,o.y+d.y*p);if(fa<=0){return p;}
  float hit=-1;for(int k=1;k<=2;k++){float m=t+(te2-t)*k*.5f,fm=o.z+d.z*m-hz(f,o.x+d.x*m,o.y+d.y*m);if(fm<=0){float A=p,B=m,Fa=fa;for(int n=0;n<9;n++){float c=.5f*(A+B),fc=o.z+d.z*c-hz(f,o.x+d.x*c,o.y+d.y*c);if(fc<=0)B=c;else A=c;}hit=A;(void)Fa;break;}p=m;fa=fm;}
  if(hit>=0)return hit;t=te;if((it&3)==0)L=1<f->nl?1:0;}
 return -1;}
// ---- triangles ----
typedef struct{V a,e1,e2;}Tr;typedef struct{float lo[3];int l;float hi[3];int n;}Nd;
static Tr*TR;static int*TI;static Nd*ND;static int nn,NTR;static float*TN,*TC;static uint8_t*TM;static float*UVW;
static float*BC,*BLo,*BHi;static int*ID;
static int bld(int s,int e){int me=nn++;Nd*q=ND+me;for(int k=0;k<3;k++){q->lo[k]=1e9;q->hi[k]=-1e9;}float cl_[3]={1e9,1e9,1e9},ch[3]={-1e9,-1e9,-1e9};for(int i=s;i<e;i++){int t=ID[i];for(int k=0;k<3;k++){if(BLo[t*3+k]<q->lo[k])q->lo[k]=BLo[t*3+k];if(BHi[t*3+k]>q->hi[k])q->hi[k]=BHi[t*3+k];float c=BC[t*3+k];if(c<cl_[k])cl_[k]=c;if(c>ch[k])ch[k]=c;}}
 if(e-s<=4){q->l=s;q->n=e-s;return me;}
 float best=1e30;int ba=-1,bb=0;for(int ax=0;ax<3;ax++){float w=ch[ax]-cl_[ax];if(w<1e-5f)continue;float lo[12][3],hi[12][3];int c[12]={0};for(int b=0;b<12;b++)for(int k=0;k<3;k++){lo[b][k]=1e9;hi[b][k]=-1e9;}for(int i=s;i<e;i++){int t=ID[i],b=(int)((BC[t*3+ax]-cl_[ax])/w*11.999f);c[b]++;for(int k=0;k<3;k++){if(BLo[t*3+k]<lo[b][k])lo[b][k]=BLo[t*3+k];if(BHi[t*3+k]>hi[b][k])hi[b][k]=BHi[t*3+k];}}
  float ra[12];int rc[12];float L[3]={1e9,1e9,1e9},H[3]={-1e9,-1e9,-1e9};int n=0;for(int b=11;b>0;b--){n+=c[b];for(int k=0;k<3;k++){if(lo[b][k]<L[k])L[k]=lo[b][k];if(hi[b][k]>H[k])H[k]=hi[b][k];}float x=H[0]-L[0],y=H[1]-L[1],z=H[2]-L[2];ra[b]=n?x*y+y*z+z*x:0;rc[b]=n;}
  for(int k=0;k<3;k++){L[k]=1e9;H[k]=-1e9;}n=0;for(int b=0;b<11;b++){n+=c[b];for(int k=0;k<3;k++){if(lo[b][k]<L[k])L[k]=lo[b][k];if(hi[b][k]>H[k])H[k]=hi[b][k];}if(!n||!rc[b+1])continue;float x=H[0]-L[0],y=H[1]-L[1],z=H[2]-L[2],C=(x*y+y*z+z*x)*n+ra[b+1]*rc[b+1];if(C<best){best=C;ba=ax;bb=b;}}}
 int m;if(ba<0)m=(s+e)/2;else{float w=ch[ba]-cl_[ba];int i=s,j=e-1;while(i<=j){int b=(int)((BC[ID[i]*3+ba]-cl_[ba])/w*11.999f);if(b<=bb)i++;else{int t=ID[i];ID[i]=ID[j];ID[j]=t;j--;}}m=i;if(m==s||m==e)m=(s+e)/2;}
 bld(s,m);int r=bld(m,e);ND[me].l=r;ND[me].n=0;return me;}
void set_tris(const float*P,const float*Nn,const float*C,const uint8_t*M,int n){NTR=n;TR=malloc(sizeof(Tr)*n);TN=malloc(36L*n);TC=malloc(12L*n);TM=malloc(n);BC=malloc(12L*n);BLo=malloc(12L*n);BHi=malloc(12L*n);ID=malloc(4L*n);ND=malloc(sizeof(Nd)*(2L*n+2));
 for(int i=0;i<n;i++){ID[i]=i;for(int k=0;k<3;k++){float a=P[i*9+k],b=P[i*9+3+k],c=P[i*9+6+k];float l=fminf(a,fminf(b,c)),h=fmaxf(a,fmaxf(b,c));BLo[i*3+k]=l;BHi[i*3+k]=h;BC[i*3+k]=.5f*(l+h);}}
 nn=0;bld(0,n);for(int i=0;i<n;i++){int t=ID[i];const float*p=P+t*9;V a=v(p[0],p[1],p[2]);TR[i].a=a;TR[i].e1=sub(v(p[3],p[4],p[5]),a);TR[i].e2=sub(v(p[6],p[7],p[8]),a);memcpy(TN+i*9,Nn+t*9,36);memcpy(TC+i*3,C+t*3,12);TM[i]=M[t];}
 free(BC);free(BLo);free(BHi);free(ID);}
static float trt(V o,V d,float t0,float tm,int*id,float*bu,float*bv,int any){*id=-1;if(!NTR)return tm;float ix=1/(fabsf(d.x)<1e-9f?1e-9f:d.x),iy=1/(fabsf(d.y)<1e-9f?1e-9f:d.y),iz=1/(fabsf(d.z)<1e-9f?1e-9f:d.z);int st[64],sp=0;st[sp++]=0;float bt=tm;
 while(sp){int k=st[--sp];Nd*q=ND+k;float a=(q->lo[0]-o.x)*ix,b=(q->hi[0]-o.x)*ix,lo=fminf(a,b),hi=fmaxf(a,b);a=(q->lo[1]-o.y)*iy;b=(q->hi[1]-o.y)*iy;lo=fmaxf(lo,fminf(a,b));hi=fminf(hi,fmaxf(a,b));a=(q->lo[2]-o.z)*iz;b=(q->hi[2]-o.z)*iz;lo=fmaxf(lo,fminf(a,b));hi=fminf(hi,fmaxf(a,b));if(hi<fmaxf(lo,t0)||lo>bt)continue;
  if(q->n){for(int i=q->l;i<q->l+q->n;i++){Tr*T=TR+i;V p=cross(d,T->e2);float D=dot(T->e1,p);if(fabsf(D)<1e-12f)continue;float iD=1/D;V s=sub(o,T->a);float u=dot(s,p)*iD;if(u<0||u>1)continue;V r=cross(s,T->e1);float w=dot(d,r)*iD;if(w<0||u+w>1)continue;float t=dot(T->e2,r)*iD;if(t>t0&&t<bt){bt=t;*id=i;*bu=u;*bv=w;if(any)return bt;}}}
  else{st[sp++]=k+1;st[sp++]=q->l;}}
 return bt;}
// ---- textures ----
typedef struct{int n,nl;float*p[12];}Tx;static Tx TX[8];
void set_tex(int k,const float*p,int n){Tx*t=TX+k;t->n=n;t->nl=0;float*q=malloc(12L*n*n);memcpy(q,p,12L*n*n);t->p[0]=q;t->nl=1;int m=n;while(m>1){int h=m/2;float*s=t->p[t->nl-1],*d=malloc(12L*h*h);for(int j=0;j<h;j++)for(int i=0;i<h;i++)for(int c=0;c<3;c++)d[(j*h+i)*3+c]=.25f*(s[((2*j)*m+2*i)*3+c]+s[((2*j)*m+2*i+1)*3+c]+s[((2*j+1)*m+2*i)*3+c]+s[((2*j+1)*m+2*i+1)*3+c]);t->p[t->nl++]=d;m=h;}}
I V tl(Tx*t,int l,float u,float w){int n=t->n>>l;float x=fr(u)*n-.5f,y=fr(w)*n-.5f;float fx=floorf(x),fy=floorf(y);int i=(int)fx&(n-1),j=(int)fy&(n-1),i1=(i+1)&(n-1),j1=(j+1)&(n-1);x-=fx;y-=fy;float*p=t->p[l],*a=p+(j*n+i)*3,*b=p+(j*n+i1)*3,*c=p+(j1*n+i)*3,*d=p+(j1*n+i1)*3;float A=(1-x)*(1-y),B=x*(1-y),C=(1-x)*y,D=x*y;return v(a[0]*A+b[0]*B+c[0]*C+d[0]*D,a[1]*A+b[1]*B+c[1]*C+d[1]*D,a[2]*A+b[2]*B+c[2]*C+d[2]*D);}
I V tx(int k,float x,float y,float sz,float fp){Tx*t=TX+k;float l=log2f(fmaxf(1e-6f,fp/sz*t->n));l=cl(l,0,t->nl-1.01f);int a=l;return mix(tl(t,a,x/sz,y/sz),tl(t,a+1,x/sz,y/sz),l-a);}
// texture slots: 0 cliff A, 1 cliff B, 2 rock, 3 sand, 4 blocks, 5 turf, 6 relief (r height, g paint, b mask)
static int16_t*MK;static uint8_t*KN,*KF;static float*SK;static int SW,SH;static V SUN;static float SROT;static V SUNC={6.5f,5.15f,3.55f};static float PLAN=0;
I V hzc(V d){float cs=dot(nrm(v(d.x,d.y,1e-4f)),nrm(v(SUN.x,SUN.y,0)));float g=powf(fmaxf(0,.5f+.5f*cs),2.5f);return mix(v(.92f,1.06f,1.16f),v(2.15f,1.80f,1.30f),g);}
I V sky(V d){float u=fr(atan2f(d.x,d.y)/6.2831853f+SROT),w=acosf(cl(d.z,-1,1))/3.14159265f;if(w>.499f)w=.499f;float x=u*SW-.5f,y=w*SH-.5f;if(y<0)y=0;float fx=floorf(x),fy=floorf(y);int i=((int)fx+SW)%SW,j=fy,i1=(i+1)%SW,j1=j+1<SH?j+1:j;x-=fx;y-=fy;float*a=SK+(j*SW+i)*3,*b=SK+(j*SW+i1)*3,*c=SK+(j1*SW+i)*3,*e=SK+(j1*SW+i1)*3;V r=v(0,0,0);float A=(1-x)*(1-y),B=x*(1-y),C=(1-x)*y,D=x*y;r.x=a[0]*A+b[0]*B+c[0]*C+e[0]*D;r.y=a[1]*A+b[1]*B+c[1]*C+e[1]*D;r.z=a[2]*A+b[2]*B+c[2]*C+e[2]*D;
 float hzn=expf(-fmaxf(0,d.z)*9.f);return mix(r,hzc(d),hzn*.85f);}
void init(float*zn,int w,int h,float x0,float y0,float r,float*zf,int fw,int fh,float fx,float fy,float fr_,int16_t*mk,uint8_t*kn,uint8_t*kf,float*sk,int sw,int sh,float*sun,float srot){N=(HF){.z=zn,.w=w,.h=h,.x0=x0,.y0=y0,.r=r};F=(HF){.z=zf,.w=fw,.h=fh,.x0=fx,.y0=fy,.r=fr_};
 for(int j=0;j<fh;j++)for(int i=0;i<fw;i++){float x=fx+i*fr_,y=fy+j*fr_;if(inb(&N,x,y,14))zf[(long)j*fw+i]-=60;}
 build(&N);build(&F);MK=mk;KN=kn;KF=kf;SK=sk;SW=sw;SH=sh;SUN=v(sun[0],sun[1],sun[2]);SROT=srot;uint32_t s=77;for(int j=0;j<256;j++)for(int i=0;i<256;i++){s=hs(s+i*7+j*131+1);NT[j][i]=s/4294967296.f;}}
static float PZ=600;void set_plan(float p){PLAN=p;}void set_pz(float p){PZ=p;}
typedef struct{float t;int k;int id;float u,w;}Hit;  // k: 0 sky 1 near 2 far 3 tri 4 water
static Hit trace(V o,V d,float t0,float tm,int any,int full){Hit h={tm,0,-1,0,0};float t=hft(&N,o,d,t0,tm);if(t>=0){h.t=t;h.k=1;if(any)return h;}
 if(full&&(d.z<.12f||o.z>140)){t=hft(&F,o,d,t0,h.t);if(t>=0&&t<h.t){float x=o.x+d.x*t,y=o.y+d.y*t;if(!inb(&N,x,y,8)){h.t=t;h.k=2;if(any)return h;}}}
 int id;float u,w;t=trt(o,d,t0,h.t,&id,&u,&w,any);if(id>=0){h.t=t;h.k=3;h.id=id;h.u=u;h.w=w;if(any)return h;}
 return h;}
I float mk(float x,float y,int c){float u=(x-N.x0)/N.r,w=(y-N.y0)/N.r;if(u<0||w<0||u>=N.w-1||w>=N.h-1)return -30;int i=u,j=w;u-=i;w-=j;int16_t*p=MK+((long)j*N.w+i)*4+c;long s=(long)N.w*4;return .01f*((p[0]*(1-u)+p[4]*u)*(1-w)+(p[s]*(1-u)+p[s+4]*u)*w);}
typedef struct{V a,n;float gl,tr;}Mt;

static const float LX=.35f,LY=.5f,LZ=.15f;
I float gry(V c){return dot(c,v(LX,LY,LZ));}
// the stone: beds stood on edge. A face along the bed is one worn sheet; a face across it (the river's gates, the ends) shows every layer
static V stone(V p,V n,float fp,V*bn){float ax=fabsf(n.x),ay=fabsf(n.y),w=ss(.30f,.62f,1-n.z);float ac=ss(.35f,.75f,ay/(ax+ay+1e-4f));
 float u1=p.y,u2=p.x;float A=mixf(gry(tx(0,u1,p.z+40,24,fp)),gry(tx(0,u2,p.z+40,24,fp)),ac),B=mixf(gry(tx(1,u1+3,p.z*.8f+11,9,fp)),gry(tx(1,u2+3,p.z*.8f+11,9,fp)),ac),C=gry(tx(1,p.x,p.y,7,fp)),D=mixf(gry(tx(2,u1,p.z,2.9f,fp)),gry(tx(2,u2,p.z,2.9f,fp)),ac);
 float g=A*.55f+B*.45f;float wn=1-ss(.05f,.4f,fp);V c=mul(mix(v(.300f,.285f,.250f),v(.440f,.395f,.315f),ss(.35f,.66f,fb(u1*.017f+u2*.02f,p.z*.02f))),.34f+1.55f*g);c=mul(c,mixf(1,.70f+.62f*D,wn));
 // layers, seen end on
 float q=p.x+2.2f*(fb(p.y*.03f,p.z*.022f)-.5f)*2+.03f*p.z;int b=(int)floorf(q/2.7f);float h=hf(b,5),h2=hf(b,9),t=fr(q/2.7f);V bed=mix(v(.60f,.60f,.62f),v(1.25f,1.13f,.93f),h);bed=mix(bed,v(1.18f,.80f,.52f),ss(.76f,.88f,h2)*.8f);bed=mul(bed,1-.55f*ss(.13f,0,t)*(1-ss(.8f,3.f,fp)));c=mix(c,had(c,bed),ac*w*.92f);
 // upright flutes and cracks on the sheets
 float fl=fb(u1*.16f+u2*.05f,p.z*.012f),ck=ss(.035f,0,fabsf(fb(u1*.075f+7,p.z*.028f)-.5f));c=mul(c,mixf(1,(.70f+.60f*fl)*(1-.50f*ck),(1-ac)*w));float st=ss(.55f,.80f,fb((u1+u2)*.22f,p.z*.018f+3));c=mix(c,had(c,v(.50f,.50f,.50f)),st*.7f*w);
 // green on it: moss in the damp, tufts on every ledge
 float ms=fb((u1+u2)*.045f+2,p.z*.034f)*.55f+fb((u1+u2)*.19f,p.z*.13f+4)*.30f+.25f*C;float mo=ss(.46f,.60f,ms+.62f*(n.z-.10f)+.05f*ac*-1);V mc=mul(mix(v(.070f,.108f,.030f),v(.150f,.185f,.055f),fb(p.x*.3f+p.y*.2f,p.z*.3f)),.45f+1.35f*gry(tx(4,u1+u2,p.z,3.1f,fp)));c=mix(c,mc,mo*.93f);
 V top=mul(v(.33f,.31f,.27f),.4f+1.5f*C);c=mix(mix(top,mc,ss(.40f,.55f,fb(p.x*.17f,p.y*.17f))),c,w);
 *bn=v((g-.4f)*1.5f*w*(1-mo*.4f)+(fl-.5f)*.9f*(1-ac)*w,(D-.4f)*.5f*w,mo*(vn(p.x*1.7f+p.y,p.z*1.7f)-.5f)*1.0f);return c;}
static V turfn(V p,float fp,float*tA,float*tB){*tA=tx(5,p.x,p.y,1.7f,fp).y;*tB=tx(5,p.x+.2f,p.y,.43f,fp).y;return v(0,0,0);}
static Mt ground(V p,V n,float t,float fp,int near){Mt m;m.gl=0;m.tr=0;int k;float fF=-30,fG=-30,fB=-30,fT=-30;if(near){float jx=.9f*(vn(p.x*1.3f,p.y*1.3f)-.5f),jy=.9f*(vn(p.x*1.3f+40,p.y*1.3f)-.5f);float ux=.55f*(vn(p.x*2.9f,p.y*2.9f)-.5f),uy=.55f*(vn(p.x*2.9f+20,p.y*2.9f)-.5f);int i=cl((p.x+ux-N.x0)/N.r+.5f,0,N.w-1),j=cl((p.y+uy-N.y0)/N.r+.5f,0,N.h-1);k=KN[(long)j*N.w+i];if(k==4&&n.z<(p.x>590?.80f:.985f))k=5;if(k==0||k==1||k==3||k==5||k==8){i=cl((p.x+jx-N.x0)/N.r+.5f,0,N.w-1);j=cl((p.y+jy-N.y0)/N.r+.5f,0,N.h-1);int k2=KN[(long)j*N.w+i];if(k2!=4)k=k2;}fF=mk(p.x,p.y,0);fG=mk(p.x,p.y,1);fB=mk(p.x,p.y,2);fT=mk(p.x,p.y,3);}
 else{int i=(p.x-F.x0)/F.r,j=(p.y-F.y0)/F.r;i=cl(i,0,F.w-1);j=cl(j,0,F.h-1);k=KF[(long)j*F.w+i];}
 float sl=1-n.z;V bn=v(0,0,0),c;float n2=fb(p.x*.31f,p.y*.31f);
 if(k==9&&n.z<.80f&&p.x<745&&p.x>-790&&fabsf(p.y-10)<760)k=1;if(k==9){m.a=v(.93f,.94f,.96f);m.n=nrm(v(n.x*.6f,n.y*.6f,1));m.tr=-1;return m;}
 if(k==4){m.a=v(.05f,.10f,.09f);m.n=v(0,0,1);m.gl=2;return m;}
 float tA=tx(5,p.x,p.y,1.7f,fp).y,tB=tx(5,p.x+.2f,p.y,.43f,fp).y,tC=tx(5,p.x,p.y,9.1f,fp).y;float nr=ss(.05f,.008f,fp);
 // hill grass, ferns, dwarf bamboo
 V g1=mix(v(.092f,.150f,.040f),v(.190f,.232f,.074f),ss(.36f,.66f,fb(p.x*.045f+5,p.y*.045f)));g1=mix(g1,v(.060f,.098f,.028f),ss(.50f,.66f,fb(p.x*.11f+1,p.y*.11f+8))*.75f);g1=mul(g1,(.36f+1.25f*tA)*(.72f+.56f*n2)*mixf(1,.55f+tB*.9f,nr));c=g1;bn=v((tA-.4f)*.8f,(n2-.5f)*.9f,0);
 {V b2;V st=stone(p,n,fp,&b2);float s=k==1?ss(.05f,.18f,sl+.1f):ss(.24f,.40f,sl+.14f*(n2-.5f));c=mix(c,st,s);bn=mix(bn,v(b2.x*fabsf(n.y)+b2.z*.5f,-b2.x*fabsf(n.x)+b2.z*.4f,b2.y),s);}
 if(k==3){float cz=p.z*1.0f+0;float rw=fabsf(fr((p.y*.93f+p.x*.12f+3*fb(p.x*.02f,p.y*.02f))/1.5f)-.5f)*2;(void)cz;V tea=mul(mix(v(.040f,.085f,.022f),v(.105f,.175f,.042f),ss(.35f,.8f,rw)),.5f+1.1f*tB);c=mix(c,tea,ss(.3f,.15f,sl));bn=v(0,(rw-.5f)*.5f,0);}
 if(k==5||k==8){float gg=gry(tx(6,p.x,p.y,k==8?3.1f:2.2f,fp));V gr=mul(k==8?v(.60f,.565f,.50f):v(.30f,.285f,.25f),.35f+1.5f*gg);c=gr;bn=v((gg-.4f)*.8f,(gg-.4f)*.5f,0);}
 if(near&&fmaxf(fmaxf(fF,fG),fmaxf(fB,fT))>-18){float bl=mixf(1,.30f+tB*1.4f,nr)*mixf(1,.62f+tA*.76f,ss(.12f,.02f,fp))*(.86f+.28f*tC);
  V rough=mul(mix(v(.098f,.165f,.040f),v(.185f,.232f,.068f),ss(.36f,.64f,fb(p.x*.13f+5,p.y*.13f))),(.40f+1.2f*tA)*(.8f+.4f*n2)*mixf(1,.55f+tB*.9f,nr));
  float mw=ss(-.12f,.12f,sinf((p.x*.86f+p.y*.5f)*3.14159f/6.2f)),mw2=ss(-.1f,.1f,sinf((p.x*-.7f+p.y*.72f)*3.14159f/6.2f));V fair=mul(mix(v(.105f,.210f,.040f),v(.150f,.268f,.056f),mw),mixf(.95f,1.05f,mw2)*bl*(.88f+.24f*n2));
  V grn=mul(mix(v(.150f,.300f,.072f),v(.176f,.338f,.084f),ss(-.1f,.1f,sinf(p.x*3.14159f/1.5f))),(.93f+.14f*tA)*mixf(1,.62f+tB*.76f,nr));
  float hard=(k==1||k==5||k==8)?1:0;float ed=mixf(6.5f,1.6f,hard);float tE=fmaxf(fmaxf(fF+ed,fG+ed),fT+1.8f)+(hard>.5f?1.4f:4.5f)*(fb(p.x*.33f,p.y*.33f)-.5f)*2+.9f*(vn(p.x*3,p.y*3)-.5f);float soft=1-ss(.42f,.62f,sl);float w=ss(-.8f,.8f,tE)*soft;
  c=mix(c,rough,w);float aa=fmaxf(fp,.03f);float ste=1-ss(.36f,.52f,sl);float cu=ss(-aa,aa,fF)*ste;c=mix(c,fair,cu);c=mix(c,mul(fair,1.13f),ss(-aa,aa,fG+2.8f)*ste);float gr=ss(-aa,aa,fG);c=mix(c,grn,gr);float te=ss(-aa,aa,fT);c=mix(c,mul(fair,1.06f),te);
  float bk=ss(-aa,aa,fB);V bs;float al=fmaxf(w,fmaxf(cu,bk));bn=mul(bn,1-al);if(nr>0){bn.x+=(tB-.4f)*.5f*nr*al*(1-gr*.7f)*(1-bk);bn.y+=(tA-.4f)*.5f*nr*al*(1-gr*.7f)*(1-bk);}
  if(k==7){float r1=1e9;int ri=0;static const float RK[5][3]={{80,-441,3.0f},{81,-468,3.6f},{104,-470,2.6f},{128,-469,3.2f},{131,-427,2.6f}};for(int i=0;i<5;i++){float q=hypotf(p.x-RK[i][0],(p.y-RK[i][1])*1.15f)-RK[i][2];if(q<r1){r1=q;ri=i;}}(void)ri;float ph=r1<4.2f?r1:(p.y+.5f*sinf(p.x*.22f));float a=sinf(ph*6.2832f/.62f);float f1=1-ss(.10f,.35f,fp);bs=mul(v(.72f,.70f,.65f),(1+.20f*a*f1)*(.93f+.1f*tB));if(bk>.5f){float cx=.5f*a*f1;bn=r1<4.2f?v(cx*.7f,cx*.7f,0):v(0,cx,0);}}
  else if(k==8){float gg=gry(tx(6,p.x,p.y,3.1f,fp));bs=mul(v(.62f,.585f,.52f),.45f+1.25f*gg);}
  else{bs=mul(mix(v(.73f,.67f,.545f),v(.80f,.75f,.63f),fb(p.x*.25f,p.y*.25f)),.90f+.16f*fb(p.x*1.9f,p.y*1.9f));bs=mul(bs,.90f+.22f*gry(tx(3,p.x,p.y,5.3f,fp)));float wa=p.x*.7f+p.y*.7f+2.f*fb(p.x*.09f,p.y*.06f);bs=mul(bs,1+.07f*sinf(wa*6.2832f/.40f)*(1-ss(.04f,.14f,fp))*ss(.2f,.08f,sl));}
  c=mix(c,v(.055f,.070f,.020f),ss(-.7f,-.08f,fB)*(1-bk)*(k==7?.0f:.7f)*w);c=mix(c,bs,bk);
  if(k==7&&fB>-1.0f&&fB<=0)c=mul(v(.42f,.41f,.38f),.7f+.6f*tB);}
 m.a=mul(c,1.02f);m.n=nrm(add(n,bn));return m;}
static V gnorm(HF*f,V p,float e){float x=hz(f,p.x-e,p.y)-hz(f,p.x+e,p.y),y=hz(f,p.x,p.y-e)-hz(f,p.x,p.y+e);return nrm(v(x,y,2*e));}
static Mt surf(V o,V d,Hit*h,float pa){V p=add(o,mul(d,h->t));float fp=pa*h->t;Mt m;if(h->k==1){V n=gnorm(&N,p,fmaxf(.38f,fp*.8f));m=ground(p,n,h->t,fp/fmaxf(.25f,fabsf(dot(n,d))),1);return m;}
 if(h->k==2){V n=gnorm(&F,p,fmaxf(7,fp));m=ground(p,n,h->t,fp/fmaxf(.25f,fabsf(dot(n,d))),0);return m;}
 int i=h->id;float*q=TN+i*9;float a=1-h->u-h->w;V n=nrm(v(q[0]*a+q[3]*h->u+q[6]*h->w,q[1]*a+q[4]*h->u+q[7]*h->w,q[2]*a+q[5]*h->u+q[8]*h->w));V gn=nrm(cross(TR[i].e1,TR[i].e2));if(dot(gn,d)>0)gn=mul(gn,-1);if(dot(n,gn)<0)n=mul(n,-1);float*c=TC+i*3;int k=TM[i];m.gl=0;m.tr=0;m.n=n;V al=v(c[0],c[1],c[2]);
 if(k==1){V b2;V st=stone(p,n,fp,&b2);m.a=had(st,al);m.n=nrm(add(n,v(b2.x*fabsf(n.y)*.8f,-b2.x*fabsf(n.x)*.8f,b2.y*.6f)));}          // living rock
 else if(k==2){float u=(n.x*n.x>n.y*n.y)?p.y:p.x;float g=.88f+.2f*fb(u*.6f,p.z*.6f);m.a=mul(al,g*(1-.25f*ss(.55f,.8f,fb(u*.5f,p.z*.07f))));}                // limewashed wall
 else if(k==3){m.a=al;m.tr=.55f;m.n=nrm(add(n,v(0,0,.35f)));}                                    // needles, leaves
 else if(k==4){float u=p.x*.7f+p.y*.7f;m.a=mul(al,.72f+.5f*vn(u*1.3f,p.z*7));}                   // timber
 else if(k==5){m.a=al;m.gl=.35f;}                                                                 // gilt, tile
 else if(k==6){m.a=al;m.tr=.7f;}                                                                 // cloth
 else if(k==7){float f=fb((p.x+p.y)*1.6f,p.z*.10f);m.a=mul(v(.93f,.96f,1.f),.70f+.42f*f);m.tr=.6f;}  // falling water
 else if(k==8){m.a=al;m.gl=-1;}                                                                   // lamp
 else m.a=al;return m;}
I float den(V p){float r=0;if(p.z<20)r=.050f*expf(-fmaxf(0,p.z+20)/5.2f);float o=fmaxf(fabsf(p.x),fabsf(p.y));if(p.z<190&&p.z>-22){float far=ss(640,1500,o);float q=(p.z-(20+50*fb(p.x*.0011f+3,p.y*.0011f)))/(24+26*far);float b=expf(-q*q)*ss(.46f,.66f,fb(p.x*.0040f+1.7f,p.y*.0040f+p.z*.010f));r+=b*(.0100f*far+.00045f);}if(p.z<72&&p.z>-24){float a=(p.x-613)/11,b=(p.y+25)/12,c=(p.y-34)/9,e=(p.z+21)/11;if(a*a<9)r+=.075f*(expf(-a*a-b*b-e*e)+.8f*expf(-a*a-c*c-e*e));a=(p.x+443)/9;b=(p.y+439)/8;e=(p.z-43)/9;if(a*a<9&&b*b<9)r+=.045f*expf(-a*a-b*b-e*e);}return r+.00036f*expf(-fmaxf(0,p.z)/420);}
I float lit(V p,V n,float r1,float r2);
static V fogs(V c,V d,float t,V o,float r1,float r2,float r3){if(PLAN>.5f)return c;float T=fminf(t,5200);float tr=1;V L=v(0,0,0);int K=13;float cs=dot(d,SUN);V sc=mul(SUNC,.055f+.22f*powf(fmaxf(0,.5f+.5f*cs),6));V am=mix(v(.70f,.80f,.90f),v(.90f,.88f,.82f),fmaxf(0,.5f+.5f*cs));float sh=-1;int pk=(int)(r2*K*.75f);for(int i=0;i<K;i++){float a=(float)i/K,b=(float)(i+1)/K;a*=a;b*=b;float x=T*(a+(b-a)*r1),dx=T*(b-a);V p=add(o,mul(d,x));if(i==pk)sh=lit(p,v(0,0,1),r3,r1);float e=1-expf(-den(p)*dx);V S=add(am,mul(sc,sh<0?.8f:sh));L=add(L,mul(S,tr*e));tr*=1-e;}return add(mul(c,tr),L);}
static V fog(V c,V d,float t,V o){return fogs(c,d,t,o,.5f,.99f,.5f);}
I float lit(V p,V n,float r1,float r2){V s=SUN;V a=nrm(cross(s,v(0,0,1))),b=cross(s,a);float q=.012f*sqrtf(r1),w=6.2832f*r2;s=nrm(add(s,add(mul(a,q*cosf(w)),mul(b,q*sinf(w)))));Hit h=trace(p,s,.02f,700,1,0);return h.k?0:1;}
I V amb0(V n){return mix(v(.74f,.74f,.60f),v(1.05f,1.18f,1.36f),.5f+.5f*n.z);}
static V hemi(V n,float a,float b){float r=sqrtf(a),t=6.2832f*b;V u=nrm(cross(fabsf(n.z)<.9f?v(0,0,1):v(1,0,0),n)),w=cross(n,u);return nrm(add(add(mul(u,r*cosf(t)),mul(w,r*sinf(t))),mul(n,sqrtf(1-a))));}
#define LIPX_ 626.f
#define RN (*sd=hs(*sd+0x9e3779b9u),(*sd)*(1.f/4294967296.f))
static V shade(V o,V d,float pa,uint32_t*sd,float*depth){
 if(fabsf(d.x)<4e-5f)d.x=4e-5f;if(fabsf(d.y)<4e-5f)d.y=4e-5f; Hit h=trace(o,d,.05f,14000,0,1);*depth=h.k?h.t:1e6f;if(!h.k)return fogs(sky(d),d,5200,o,RN,RN,RN);V p=add(o,mul(d,h.t));
 Mt m=surf(o,d,&h,pa);
 if(m.gl==2){float fp=pa*h.t;int riv=p.z<.6f;float a1=1-ss(.06f,.5f,fp),a2=1-ss(.5f,3.f,fp);V n=v(0,0,1);if(riv){float x=p.x,y=p.y,a=fb(x*.16f,y*.5f);n.x-=(fb(x*.16f+.05f,y*.5f)-a)*1.0f*a2;n.y-=(fb(x*.16f,y*.5f+.05f)-a)*1.5f*a2;a=fb(x*.9f,y*1.9f);n.x-=(fb(x*.9f+.1f,y*1.9f)-a)*.45f*a1;n.y-=(fb(x*.9f,y*1.9f+.1f)-a)*.6f*a1;}else{float a=fb(p.x*.5f,p.y*.5f);n.x-=(fb(p.x*.5f+.1f,p.y*.5f)-a)*.05f*a2;n.y-=(fb(p.x*.5f,p.y*.5f+.1f)-a)*.05f*a2;}
  n=nrm(n);V r=sub(d,mul(n,2*dot(d,n)));if(r.z<.01f)r.z=.01f;r=nrm(r);V q0=add(p,v(0,0,.04f));Hit g=trace(q0,r,.05f,2500,0,1);V rc;if(!g.k){rc=sky(r);float sp=fmaxf(0,dot(r,SUN));rc=add(rc,mul(SUNC,powf(sp,600)*6.f+powf(sp,70)*.25f));}else{Mt w=surf(q0,r,&g,pa*2);if(w.gl==2){w.gl=0;w.a=v(.25f,.32f,.33f);}V q=add(add(q0,mul(r,g.t)),mul(w.n,.1f));rc=had(w.a,add(mul(SUNC,fmaxf(0,dot(w.n,SUN))*lit(q,w.n,RN,RN)),mul(amb0(w.n),.7f)));rc=fogs(rc,r,g.t,q0,RN,.99f,.5f);}
  float f=riv?.022f+.978f*powf(1-cl(-dot(d,n),0,1),5):.20f+.80f*powf(1-cl(-dot(d,n),0,1),3);
  // how close is the bank, and is it broken water
  float bnk=9;for(int i=0;i<8;i++){float an=i*.7854f;for(int j=1;j<=3;j++){float x=p.x+cosf(an)*j*1.5f,y=p.y+sinf(an)*j*1.5f;if(hz(&N,x,y)>p.z+.05f){if(j*1.5f<bnk)bnk=j*1.5f;break;}}}
  V body=riv?mix(v(.105f,.165f,.125f),v(.028f,.125f,.115f),ss(1,6,bnk)):mix(v(.120f,.140f,.095f),v(.085f,.135f,.130f),ss(1,5,bnk));body=mul(body,1.7f*(.45f+.55f*lit(q0,v(0,0,1),RN,RN)));V c=add(mul(body,1-f),mul(rc,f));if(PLAN>.5f)c=riv?v(.12f,.36f,.36f):mix(v(.42f,.56f,.62f),v(.30f,.44f,.50f),fb(p.x*.05f,p.y*.05f));
  if(riv){float ra=ss(.56f,.70f,fb(p.x*.045f+2,p.y*.02f)+.25f*ss(585,622,p.x)+.10f*ss(3.2f,1.4f,bnk));float fo=ra*ss(.45f,.60f,fb(p.x*.8f,p.y*2.3f)*.6f+fb(p.x*2.7f,p.y*5.f)*.4f);if(p.x>LIPX_-7)fo=fmaxf(fo,ss(LIPX_-7,LIPX_,p.x)*.9f);if(fo>.01f)c=mix(c,add(mul(SUNC,.75f*fmaxf(.1f,SUN.z)*lit(q0,v(0,0,1),RN,RN)),v(.62f,.70f,.78f)),fo*.88f);}
  return PLAN>.5f?c:fogs(c,d,h.t,o,RN,RN,RN);}
 if(m.tr==-1){float nl=dot(m.n,SUN);float w=ss(-.5f,1.f,nl);V c=add(mul(SUNC,.80f*w*(.30f+.70f*lit(add(p,v(0,0,3)),v(0,0,1),RN,RN))),mul(v(.80f,.90f,1.04f),1.25f));c=had(c,m.a);return PLAN>.5f?mul(c,.85f):fogs(c,d,h.t,o,RN,RN,RN);}
 V gn=m.n;V q=add(p,mul(gn,.04f+h.t*.0004f));if(h.k==1)q.z=fmaxf(q.z,hz(&N,q.x,q.y)+.02f);
 float nl=dot(m.n,SUN);V c=v(0,0,0);float s=lit(q,m.n,RN,RN);if(m.tr>0){float w=fabsf(nl);c=mul(SUNC,s*(nl>0?w:w*m.tr));}else if(nl>0)c=mul(SUNC,s*nl);
 {V r=hemi(m.n,RN,RN);Hit g=trace(q,r,.05f,500,0,0);V L;if(!g.k){r.z=fabsf(r.z);L=mul(sky(r),1.15f);}else{Mt b=surf(q,r,&g,pa*8+.02f);if(b.gl==2)b.a=v(.22f,.28f,.30f);if(b.tr==-1)b.a=v(1.2f,1.2f,1.25f);if(b.gl==-1)b.a=v(3,2,1);V w=add(add(q,mul(r,g.t)),mul(b.n,.08f));float bl=dot(b.n,SUN);L=mul(amb0(b.n),.42f);if(bl>0)L=add(L,mul(SUNC,bl*lit(w,b.n,RN,RN)));L=had(b.a,L);}c=add(c,L);}
 c=had(c,m.a);if(m.gl==-1)c=mul(m.a,6.f);else if(m.gl>0){V r=sub(d,mul(m.n,2*dot(d,m.n)));if(r.z>.0f)c=add(c,add(mul(had(sky(r),m.a),m.gl*.5f),had(m.a,mul(SUNC,powf(fmaxf(0,dot(r,SUN)),40)*1.5f*s*m.gl))));}return PLAN>.5f?c:fogs(c,d,h.t,o,RN,RN,RN);}
void render(const float*pos,const float*look,float fov,int W,int H,int spp,float*rgb,float*dep){V o=v(pos[0],pos[1],pos[2]),f=nrm(sub(v(look[0],look[1],look[2]),o)),r=nrm(cross(f,v(0,0,1))),u=cross(r,f);float k=tanf(fov*.5f*3.14159265f/180);float pa=2*k/H;
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){V s=v(0,0,0);float D=0;for(int n=0;n<spp;n++){uint32_t sd_=hs(hs(i+j*8191)+n*7919),*sd=&sd_;float a=RN,b=RN;float X=((i+a)-W*.5f)*2/H*k,Y=(H*.5f-(j+b))*2/H*k;V d=nrm(add(f,add(mul(r,X),mul(u,Y))));float t;V c=shade(o,d,pa,sd,&t);c.x=fminf(c.x,6);c.y=fminf(c.y,6);c.z=fminf(c.z,6);s=add(s,c);if(!n||t<D)D=t;}
  float*q=rgb+((long)j*W+i)*3;q[0]=s.x/spp;q[1]=s.y/spp;q[2]=s.z/spp;dep[(long)j*W+i]=D;}}
// straight down (or tilted by the caller's axes): plan pictures. up = direction of the top of the page
void plan(float cx,float cy,float ux,float uy,float wm,int W,int H,int spp,float*rgb){float px=wm/W;V rt=v(uy,-ux,0);
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){V s=v(0,0,0);for(int n=0;n<spp;n++){uint32_t sd_=hs(hs(i+j*8191)+n*7919),*sd=&sd_;float a=RN,b=RN;float X=(i+a-W*.5f)*px,Y=(H*.5f-(j+b))*px;V o=v(cx+rt.x*X+ux*Y,cy+rt.y*X+uy*Y,PZ);float t;s=add(s,shade(o,v(.0001f,.0001f,-1),px/PZ,sd,&t));}float*q=rgb+((long)j*W+i)*3;q[0]=s.x/spp;q[1]=s.y/spp;q[2]=s.z/spp;}}
float ztop(float x,float y){Hit h=trace(v(x,y,500),v(.0001f,.0001f,-1),.05f,1000,0,0);return 500-h.t;}
float zg(float x,float y){return hz(&N,x,y);}
float vis(const float*a,const float*b){V o=v(a[0],a[1],a[2]),d=sub(v(b[0],b[1],b[2]),o);float L=sqrtf(dot(d,d));d=mul(d,1/L);Hit h=trace(o,d,.5f,L-.5f,0,0);return h.k?h.t:-1;}
// ---- light worked out ahead for the game ----
void irr(const float*P,const float*Nn,int n,int spp,float*out){
 #pragma omp parallel for schedule(dynamic,64)
 for(int i=0;i<n;i++){V p=v(P[i*3],P[i*3+1],P[i*3+2]),m=v(Nn[i*3],Nn[i*3+1],Nn[i*3+2]),c=v(0,0,0);uint32_t sd_=hs(i*7919+13),*sd=&sd_;V q=add(p,mul(m,.12f));
  for(int k=0;k<spp;k++){V r=hemi(m,(k+RN)/spp,RN);Hit g=trace(q,r,.05f,500,0,0);V L;if(!g.k){r.z=fabsf(r.z);L=mul(sky(r),1.15f);}else{Mt b=surf(q,r,&g,.05f);if(b.gl==2)b.a=v(.22f,.28f,.30f);if(b.tr==-1)b.a=v(1.2f,1.2f,1.25f);if(b.gl==-1)b.a=v(3,2,1);V w=add(add(q,mul(r,g.t)),mul(b.n,.08f));float bl=dot(b.n,SUN);L=mul(amb0(b.n),.42f);if(bl>0)L=add(L,mul(SUNC,bl*lit(w,b.n,RN,RN)));L=had(b.a,L);}c=add(c,L);}
  out[i*3]=c.x/spp;out[i*3+1]=c.y/spp;out[i*3+2]=c.z/spp;}}
void grid_top(float x0,float y0,float r,int w,int h,float*out){   // the height of ruins and statues over each spot, -99 where there are none
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){int id;float u,t;V o=v(x0+i*r+.01f,y0+j*r+.01f,400);float b=trt(o,v(.0001f,.0001f,-1),.05f,420,&id,&u,&t,0);out[j*w+i]=id>=0?400-b:-99;}}
void grid_under(float x0,float y0,float r,int w,int h,const float*ground,float*out){   // the underside of the first ruin above the ground there, 400 where there is none
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){int id;float u,t;V o=v(x0+i*r+.01f,y0+j*r+.01f,ground[j*w+i]+.6f);float b=trt(o,v(.0001f,.0001f,1),.05f,420,&id,&u,&t,0);out[j*w+i]=id>=0?o.z+b:400;}}

// how much of the sun each spot sees (five rays inside a 2 degree disc: soft enough for a corner every metre or two)
void sunv(const float*P,const float*Nn,int n,float*out){
 #pragma omp parallel for schedule(dynamic,64)
 for(int i=0;i<n;i++){V p=v(P[i*3],P[i*3+1],P[i*3+2]),m=v(Nn[i*3],Nn[i*3+1],Nn[i*3+2]);float s=0;V a=nrm(v(-SUN.y,SUN.x,0)),b=v(SUN.y*a.z-SUN.z*a.y,SUN.z*a.x-SUN.x*a.z,SUN.x*a.y-SUN.y*a.x);static const float J[5][2]={{0,0},{1,0},{-1,0},{0,1},{0,-1}};
  for(int k=0;k<5;k++){V d=nrm(add(SUN,add(mul(a,J[k][0]*.017f),mul(b,J[k][1]*.017f))));Hit h=trace(add(p,mul(m,.12f)),d,.05f,2500,0,0);s+=h.k?0:1;}out[i]=s/5;}}
