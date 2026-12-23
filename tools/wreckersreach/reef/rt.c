// Wrecker's Reach still renderer (the Buried Kingdom's, tools/buriedkingdom/dune/rt.c, with this coast's own ground, sea and haze): a ray tracer over the height map and the ships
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
static int16_t*MK;static uint8_t*KN,*KF;static float*SK;static int SW,SH;static V SUN;static float SROT;static V SUNC={6.1f,4.75f,3.15f};static float PLAN=0;
I V hzc(V d){float cs=dot(nrm(v(d.x,d.y,1e-4f)),nrm(v(SUN.x,SUN.y,0)));float g=powf(.5f+.5f*cs,3);return mix(v(.58f,.74f,.94f),v(2.4f,1.72f,1.02f),g);}
I V sky(V d){float u=fr(atan2f(d.x,d.y)/6.2831853f+SROT),w=acosf(cl(d.z,-1,1))/3.14159265f;if(w>.499f)w=.499f;float x=u*SW-.5f,y=w*SH-.5f;if(y<0)y=0;float fx=floorf(x),fy=floorf(y);int i=((int)fx+SW)%SW,j=fy,i1=(i+1)%SW,j1=j+1<SH?j+1:j;x-=fx;y-=fy;float*a=SK+(j*SW+i)*3,*b=SK+(j*SW+i1)*3,*c=SK+(j1*SW+i)*3,*e=SK+(j1*SW+i1)*3;V r=v(0,0,0);float A=(1-x)*(1-y),B=x*(1-y),C=(1-x)*y,D=x*y;r.x=a[0]*A+b[0]*B+c[0]*C+e[0]*D;r.y=a[1]*A+b[1]*B+c[1]*C+e[1]*D;r.z=a[2]*A+b[2]*B+c[2]*C+e[2]*D;
 float hzn=expf(-fmaxf(0,d.z)*22.f);return mix(r,hzc(d),hzn*.6f);}
void init(float*zn,int w,int h,float x0,float y0,float r,float*zf,int fw,int fh,float fx,float fy,float fr_,int16_t*mk,uint8_t*kn,uint8_t*kf,float*sk,int sw,int sh,float*sun,float srot){N=(HF){.z=zn,.w=w,.h=h,.x0=x0,.y0=y0,.r=r};F=(HF){.z=zf,.w=fw,.h=fh,.x0=fx,.y0=fy,.r=fr_};
 for(int j=0;j<fh;j++)for(int i=0;i<fw;i++){float x=fx+i*fr_,y=fy+j*fr_;if(inb(&N,x,y,14))zf[(long)j*fw+i]-=60;}
 build(&N);build(&F);MK=mk;KN=kn;KF=kf;SK=sk;SW=sw;SH=sh;SUN=v(sun[0],sun[1],sun[2]);SROT=srot;uint32_t s=77;for(int j=0;j<256;j++)for(int i=0;i<256;i++){s=hs(s+i*7+j*131+1);NT[j][i]=s/4294967296.f;}}
void set_plan(float p){PLAN=p;}
typedef struct{float t;int k;int id;float u,w;}Hit;  // k: 0 sky 1 near 2 far 3 tri 4 water
static Hit trace(V o,V d,float t0,float tm,int any,int full){Hit h={tm,0,-1,0,0};float t=hft(&N,o,d,t0,tm);if(t>=0){h.t=t;h.k=1;if(any)return h;}
 if(full&&(d.z<.12f||o.z>140)){t=hft(&F,o,d,t0,h.t);if(t>=0&&t<h.t){float x=o.x+d.x*t,y=o.y+d.y*t;if(!inb(&N,x,y,8)){h.t=t;h.k=2;if(any)return h;}}}
 int id;float u,w;t=trt(o,d,t0,h.t,&id,&u,&w,any);if(id>=0){h.t=t;h.k=3;h.id=id;h.u=u;h.w=w;if(any)return h;}
 if(d.z<0&&!any){t=-o.z/d.z;if(t>t0&&t<h.t){h.t=t;h.k=4;}}return h;}
I float mk(float x,float y,int c){float u=(x-N.x0)/N.r,w=(y-N.y0)/N.r;if(u<0||w<0||u>=N.w-1||w>=N.h-1)return -30;int i=u,j=w;u-=i;w-=j;int16_t*p=MK+((long)j*N.w+i)*4+c;long s=(long)N.w*4;return .01f*((p[0]*(1-u)+p[4]*u)*(1-w)+(p[s]*(1-u)+p[s+4]*u)*w);}
typedef struct{V a,n;float gl,tr;}Mt;

static const float LX=.35f,LY=.5f,LZ=.15f;
static V slate(V p,V n,float fp,V*bn){float al=(p.x*.956f+p.y*.292f),q=(-p.x*.292f+p.y*.956f);float w=ss(.25f,.6f,1-n.z);V L=v(LX,LY,LZ);float A=dot(tx(0,al,p.z+q*.3f,9,fp),L),B=dot(tx(0,al+5,p.z*1.5f+q*.4f,3.1f,fp),L),C=dot(tx(1,p.x,p.y,5,fp),L);float g=mixf(C*.6f+B*.4f,A*.6f+B*.4f,w);V c=mul(mix(v(.115f,.112f,.118f),v(.185f,.155f,.128f),ss(.4f,.7f,fb(al*.03f+3,q*.12f))),.30f+1.75f*g);
 float bd=fr((q*.95f+p.z*.33f)/1.15f+.5f*fb(al*.05f,q*.05f));c=mul(c,1-.45f*ss(.16f,0,bd)*(1-ss(.3f,1.6f,fp)));float bd2=fr((q*.95f+p.z*.33f)/5.3f);c=mix(c,mul(v(.42f,.36f,.28f),.4f+1.1f*g),ss(.80f,.86f,bd2)*ss(1.f,.95f,bd2)*.65f);
 float wd=ss(1.7f,.2f,p.z+.9f*(fb(p.x*.2f,p.y*.2f)-.5f));c=mix(c,mul(v(.085f,.088f,.030f),.4f+1.4f*C),wd*ss(.40f,.6f,fb(p.x*.35f,p.y*.35f)));float li=ss(.60f,.72f,fb(p.x*.5f+9,p.y*.5f+p.z*.5f))*ss(3.5f,6,p.z);c=mix(c,v(.42f,.38f,.20f),li*.5f);*bn=v((A-.4f)*1.2f*w,(B-.4f)*.7f*w,(C-.4f)*.8f);return c;}
static V planks(V p,V n,V al,float fp,V*bn){float u=fabsf(n.x)>fabsf(n.y)?p.y:p.x;float r=p.z/.36f,lf=1-ss(.06f,.35f,fp);float e=fabsf(fr(r)-.5f);int ri=(int)floorf(r);float h=hf(ri,(int)floorf(u*.17f+hf(ri,3)*4));float g=vn(u*.8f+ri*3.1f,p.z*11),g2=fb(u*.5f,p.z*.5f);V c=mul(al,(.60f+.55f*h)*(.72f+.45f*g)*(.8f+.4f*g2)*(1-.62f*ss(.41f,.49f,e)*lf));float wet=ss(9.6f,7.4f,p.z+1.6f*(g2-.5f));c=mix(c,mul(v(.10f,.105f,.052f),.6f+.8f*g),wet*.55f);*bn=v(0,0,(ss(.36f,.5f,e)*(fr(r)>.5f?1:-1))*.35f*lf);return c;}
static V masonry(V p,V n,float fp,V tint,float*bmp){float u,w,bh=.85f,bw=1.9f;if(n.z>.7f){u=p.x;w=p.y;}else{u=fabsf(n.x)>fabsf(n.y)?p.y:p.x;w=p.z;}int r=(int)floorf(w/bh);float uu=u/bw+.5f*(r&1)+.23f*hf(r,3);int c=(int)floorf(uu);float fx=fabsf(fr(uu)-.5f)*bw,fy=fabsf(fr(w/bh)-.5f)*bh;float e=fmaxf(fx-(bw*.5f-.08f),fy-(bh*.5f-.06f));float j=ss(-.05f,.04f,e)*(1-ss(.10f,.5f,fp));float h=hf(r*7+c,c*3+1);float g=dot(tx(0,u,w,4.1f,fp),v(LX,LY,LZ));V col=mul(tint,(.45f+1.1f*g)*(.74f+.42f*h)*(.8f+.4f*fb(u*.13f,w*.13f)));*bmp=(1-j)*.7f+.3f*g;return mul(col,1-.5f*j);}
static Mt ground(V p,V n,float t,float fp,int near){Mt m;m.gl=0;m.tr=0;int k;float fF=-30,fG=-30,fB=-30,fT=-30;if(near){float jx=1.0f*(vn(p.x*1.3f,p.y*1.3f)-.5f),jy=1.0f*(vn(p.x*1.3f+40,p.y*1.3f)-.5f);int i=cl((p.x-N.x0)/N.r+.5f,0,N.w-1),j=cl((p.y-N.y0)/N.r+.5f,0,N.h-1);k=KN[(long)j*N.w+i];if(k==0||k==1||k==3||k==5){i=cl((p.x+jx-N.x0)/N.r+.5f,0,N.w-1);j=cl((p.y+jy-N.y0)/N.r+.5f,0,N.h-1);k=KN[(long)j*N.w+i];}fF=mk(p.x,p.y,0);fG=mk(p.x,p.y,1);fB=mk(p.x,p.y,2);fT=mk(p.x,p.y,3);}
 else{int i=(p.x-F.x0)/F.r,j=(p.y-F.y0)/F.r;i=cl(i,0,F.w-1);j=cl(j,0,F.h-1);k=KF[(long)j*F.w+i]==1&&p.x<-200?1:0;}
 float sl=1-n.z;V bn=v(0,0,0),c;float n1=fb(p.x*.02f,p.y*.02f),n2=fb(p.x*.31f,p.y*.31f);
 // sand: pale on the dunes, darker and shining toward the sea
 V sand=mix(v(.62f,.52f,.375f),v(.74f,.655f,.50f),n1);float sg=dot(tx(3,p.x,p.y,7.3f,fp),v(LX,LY,LZ));sand=mul(sand,(.90f+.18f*n2)*(.80f+.42f*sg)*.88f);
 float wz=p.z+.5f*(fb(p.x*.05f,p.y*.05f)-.5f)*2;float wet=ss(2.7f,1.4f,wz);V ws=mul(mix(v(.30f,.255f,.195f),v(.36f,.305f,.235f),n2),.85f+.25f*sg);sand=mix(sand,ws,wet);float sh=ss(1.5f,.35f,wz)*ss(.38f,.60f,fb(p.x*.03f+4,p.y*.055f));if(near&&sl<.05f)m.gl=1.0f*fmaxf(sh,.35f*wet);
 {float wa=p.x*.79f-p.y*.613f+5.5f*fb(p.x*.045f,p.y*.03f)+1.2f*vn(p.x*.22f,p.y*.13f);float f1=1-ss(.035f,.12f,fp),f2=1-ss(.5f,2.2f,fp);float st=ss(.42f,.25f,sl)*(1-wet*.6f);float a=sinf(wa*6.2832f/.42f),b=sinf((wa+3*fb(p.x*.02f,p.y*.02f))*6.2832f/6.5f);float rp=(.19f*a*f1*ss(.25f,.6f,fb(p.x*.06f,p.y*.06f+3)+.15f)+.08f*b*f2)*st;bn.x=-rp*.79f;bn.y=rp*.613f;sand=mul(sand,1+.09f*a*f1*st);if(k==3||k==5)bn=mul(bn,.4f);}
 float wl=ss(.35f,.0f,fabsf(wz-2.55f+.5f*(vn(p.x*.11f,p.y*.11f)-.5f)))*ss(.45f,.62f,fb(p.x*.7f,p.y*.7f));if(k==0)sand=mix(sand,v(.10f,.085f,.05f),wl*.7f);
 c=sand;
 // fescue and marram over the older dunes, thin on the crests and the slip faces
 float veg=0;if(k==0&&p.z>3.4f){float cov=fb(p.x*.024f+7,p.y*.024f)*.62f+fb(p.x*.12f,p.y*.12f+5)*.38f;float lee=ss(.10f,.20f,sl)*ss(.0f,.4f,n.x*.79f-n.y*.613f);float gm=near?fmaxf(fmaxf(fF,fG),fT):-30;veg=ss(.44f,.56f,cov-.20f*lee-.05f*ss(20,34,p.z)+.17f*ss(-22,-6,gm)+(near?0:.05f))*ss(3.4f,5.2f,p.z+1.5f*(n2-.5f));
  float tA=tx(5,p.x,p.y,2.3f,fp).y,tC=fb(p.x*.8f,p.y*.8f);V g1=mix(v(.255f,.225f,.090f),v(.44f,.345f,.155f),ss(.36f,.66f,fb(p.x*.06f+5,p.y*.06f)));g1=mix(g1,v(.155f,.185f,.060f),ss(.55f,.75f,fb(p.x*.035f,p.y*.035f+8))*.7f);g1=mul(g1,(.38f+1.25f*tA)*(.72f+.56f*tC));float br=ss(.42f,.60f,tC*.6f+vn(p.x*2.3f,p.y*2.3f)*.4f+.45f*(veg-.5f));veg*=mixf(br,1,ss(.3f,1.5f,fp)*.6f);c=mix(c,g1,veg*.94f);bn=mul(bn,1-veg);bn.x+=(tA-.4f)*.7f*veg;bn.y+=(tC-.5f)*.9f*veg;m.gl*=1-veg;}
 if(k==1){V b2;c=slate(p,n,fp,&b2);bn=v(b2.x*fabsf(n.y)+b2.z*.5f,-b2.x*fabsf(n.x)+b2.z*.4f,b2.y);float d=ss(.46f,.62f,fb(p.x*.10f+3,p.y*.16f)+.10f*(n2-.5f))*ss(.10f,.03f,sl)*ss(.4f,1.6f,p.z);c=mix(c,sand,d*.8f);m.gl=.55f*ss(2.2f,.4f,p.z)*(1-d);if(p.z>2.5f)m.gl=0;}
 else if(k==2){float bp;c=masonry(p,n,fp,v(.40f,.385f,.36f),&bp);bn=v(0,0,(bp-.6f)*.4f);float mo=ss(.5f,.68f,fb(p.x*.3f,p.y*.3f+p.z*.3f))*ss(9.5f,6.5f,p.z);c=mix(c,v(.10f,.115f,.04f),mo*.7f);if(n.z>.8f)c=mix(c,sand,ss(.46f,.62f,fb(p.x*.12f,p.y*.12f))*.8f);}
 else if(k==3){float a=p.y*.985f+p.x*.17f;float st=ss(-.14f,.14f,sinf((p.x*.98f-p.y*.17f)*3.14159f/5.5f));c=mul(mix(v(.40f,.335f,.245f),v(.62f,.545f,.415f),st),(.90f+.16f*n2)*(.84f+.3f*sg));float lf=1-ss(.03f,.12f,fp);bn=v(.10f*sinf((p.x*.98f-p.y*.17f)*6.2832f/.30f)*lf,0,0);m.gl=0;(void)a;}
 else if(k==5){c=mix(sand,v(.36f,.32f,.25f),.55f);float mc=ss(.03f,0,fabsf(fb(p.x*.45f+5,p.y*.45f)-.5f))*(1-ss(.1f,.6f,fp));c=mul(c,1-.35f*mc);}
 else if(k==7){V b2;c=n.z>.7f?mul(v(.36f,.33f,.285f),.6f+.7f*fb(p.x*.6f,p.y*.6f)):planks(p,n,v(.40f,.365f,.315f),fp,&b2);if(n.z<=.7f)bn=b2;}
 // turf and its edges
 if(near&&fmaxf(fmaxf(fF,fG),fmaxf(fB,fT))>-18){float tA=tx(5,p.x,p.y,1.7f,fp).y,tB=tx(5,p.x+.2f,p.y,.43f,fp).y,tC=tx(5,p.x,p.y,9.1f,fp).y;float nr=ss(.05f,.008f,fp);float bl=mixf(1,.30f+tB*1.4f,nr)*mixf(1,.62f+tA*.76f,ss(.12f,.02f,fp))*(.86f+.28f*tC);
  V rough=mul(mix(v(.215f,.215f,.075f),v(.46f,.375f,.165f),ss(.36f,.64f,fb(p.x*.13f+5,p.y*.13f))),(.40f+1.2f*tA)*(.8f+.4f*n2)*mixf(1,.55f+tB*.9f,nr));
  float mw=ss(-.12f,.12f,sinf((p.x*.86f+p.y*.5f)*3.14159f/6.2f)),mw2=ss(-.1f,.1f,sinf((p.x*-.7f+p.y*.72f)*3.14159f/6.2f));V fair=mul(mix(v(.105f,.185f,.045f),v(.150f,.240f,.062f),mw),mixf(.95f,1.05f,mw2)*bl*(.86f+.28f*n2));fair=mix(fair,mul(v(.27f,.265f,.10f),bl),ss(.55f,.78f,fb(p.x*.09f+3,p.y*.09f))*.36f);
  V grn=mul(mix(v(.135f,.275f,.078f),v(.158f,.312f,.090f),ss(-.1f,.1f,sinf(p.x*3.14159f/1.5f))),(.93f+.14f*tA)*mixf(1,.62f+tB*.76f,nr));
  float hard=(k==2||k==7||k==3||k==1||k==5)?1:0;float ed=mixf(6.5f,1.2f,hard);float tE=fmaxf(fmaxf(fF+ed,fG+ed),fT+1.8f)+(hard>.5f?1.4f:5.5f)*(fb(p.x*.33f,p.y*.33f)-.5f)*2+.9f*(vn(p.x*3,p.y*3)-.5f);float w=ss(-.8f,.8f,tE)*(1-ss(.42f,.62f,sl)*(1-ss(-2.2f,-1.4f,fB)*(k==0)));if(k==7||k==2||k==1)w=0;
  c=mix(c,rough,w);float aa=fmaxf(fp,.03f);float ste=1-ss(.46f,.60f,sl)*(1-ss(-2.2f,-1.4f,fB)*(k==0));if(k==7||k==2||k==1)ste=0;float cut_=ss(-aa,aa,fF)*ste;c=mix(c,fair,cut_);c=mix(c,mul(fair,1.12f),ss(-aa,aa,fG+3.2f)*ste);float gr=ss(-aa,aa,fG);c=mix(c,grn,gr);float te=ss(-aa,aa,fT);c=mix(c,mul(fair,1.05f),te);
  float bk=ss(-aa,aa,fB);V bs=mul(v(.80f,.71f,.55f),.92f+.12f*fb(p.x*2.2f,p.y*2.2f));if(sl>.25f&&bk>.5f){float ly=fr(p.z/.16f);bs=mul(v(.175f,.160f,.068f),(.7f+.5f*n2)*(1-.45f*ss(.3f,0,ly)*(1-ss(.03f,.15f,fp))));}if(k==6){float st=fr(p.z/.55f+.6f*fb(p.x*.12f,p.y*.12f));bs=mul(mix(v(.70f,.61f,.46f),v(.78f,.69f,.53f),fb(p.x*.25f,p.y*.25f)),.90f+.16f*fb(p.x*1.9f,p.y*1.9f));bs=mul(bs,1-.16f*ss(.16f,.30f,sl)*ss(.55f,.9f,st));float wa=p.x*.79f-p.y*.613f+2.5f*fb(p.x*.09f,p.y*.06f);bs=mul(bs,1+.10f*sinf(wa*6.2832f/.46f)*(1-ss(.04f,.14f,fp))*ss(.2f,.08f,sl));}c=mix(c,v(.10f,.10f,.03f),ss(-.8f,-.08f,fB)*(1-bk)*(k==6?.25f:.7f)*w);c=mix(c,bs,bk);float al=fmaxf(w,fmaxf(cut_,bk));bn=mul(bn,1-al);m.gl*=1-al;if(nr>0){bn.x+=(tB-.4f)*.5f*nr*al*(1-gr*.7f)*(1-bk);bn.y+=(tA-.4f)*.5f*nr*al*(1-gr*.7f)*(1-bk);}}
 m.a=v(c.x*.90f,c.y*.90f,c.z*.90f);m.n=nrm(add(n,bn));return m;}
static V gnorm(HF*f,V p,float e){float x=hz(f,p.x-e,p.y)-hz(f,p.x+e,p.y),y=hz(f,p.x,p.y-e)-hz(f,p.x,p.y+e);return nrm(v(x,y,2*e));}
static Mt surf(V o,V d,Hit*h,float pa){V p=add(o,mul(d,h->t));float fp=pa*h->t;Mt m;if(h->k==1){V n=gnorm(&N,p,fmaxf(.38f,fp*.8f));m=ground(p,n,h->t,fp/fmaxf(.25f,fabsf(dot(n,d))),1);return m;}
 if(h->k==2){V n=gnorm(&F,p,fmaxf(7,fp));m=ground(p,n,h->t,fp/fmaxf(.25f,fabsf(dot(n,d))),0);return m;}
 int i=h->id;float*q=TN+i*9;float a=1-h->u-h->w;V n=nrm(v(q[0]*a+q[3]*h->u+q[6]*h->w,q[1]*a+q[4]*h->u+q[7]*h->w,q[2]*a+q[5]*h->u+q[8]*h->w));V gn=nrm(cross(TR[i].e1,TR[i].e2));if(dot(gn,d)>0)gn=mul(gn,-1);if(dot(n,gn)<0)n=mul(n,-1);float*c=TC+i*3;int k=TM[i];m.gl=0;m.tr=0;m.n=n;V al=v(c[0],c[1],c[2]);
 if(k==1){float bp;m.a=masonry(p,n,fp,al,&bp);}
 else if(k==2){V b2;m.a=had(slate(p,n,fp,&b2),al);}
 else if(k==3){m.a=al;m.tr=.55f;}
 else if(k==4){V b2;m.a=planks(p,n,al,fp,&b2);if(fabsf(n.z)<.7f)m.n=nrm(add(n,b2));}
 else if(k==6){float g=.75f+.5f*vn(p.x*2,p.z*2);m.a=mul(al,g);m.tr=.35f;}
 else if(k==7){float r=fr(p.z/.32f),u=fabsf(n.x)>fabsf(n.y)?p.y:p.x;float h=hf((int)floorf(p.z/.32f),(int)floorf(u/.5f+.5f*(((int)floorf(p.z/.32f))&1)));m.a=mul(al,(.75f+.4f*h)*(1-.4f*ss(.2f,0,r)*(1-ss(.1f,.4f,fp))));}
 else if(k==8){m.a=mul(al,.86f+.2f*fb(p.x*.7f+p.y*.7f,p.z*.7f));m.a=mix(m.a,mul(al,.62f),ss(.55f,.75f,fb((p.x+p.y)*.5f,p.z*.12f))*.4f);}
 else if(k==9){m.a=al;m.gl=-1;}
 else m.a=al;return m;}
static V fog(V c,V d,float t,V o){float f=1-expf(-t/4300.f*expf(-fmaxf(0,o.z+d.z*t*.5f-40)/420));V h=hzc(d);return mix(c,mul(h,.92f),f*.94f);}
I float lit(V p,V n,float r1,float r2){V s=SUN;V a=nrm(cross(s,v(0,0,1))),b=cross(s,a);float q=.011f*sqrtf(r1),w=6.2832f*r2;s=nrm(add(s,add(mul(a,q*cosf(w)),mul(b,q*sinf(w)))));Hit h=trace(p,s,.02f,700,1,0);return h.k?0:1;}
I V amb0(V n){return mix(v(.62f,.50f,.36f),v(.62f,.72f,.92f),.5f+.5f*n.z);}
static V hemi(V n,float a,float b){float r=sqrtf(a),t=6.2832f*b;V u=nrm(cross(fabsf(n.z)<.9f?v(0,0,1):v(1,0,0),n)),w=cross(n,u);return nrm(add(add(mul(u,r*cosf(t)),mul(w,r*sinf(t))),mul(n,sqrtf(1-a))));}
static V shade(V o,V d,float pa,uint32_t*sd,float*depth){
#define RN (*sd=hs(*sd+0x9e3779b9u),(*sd)*(1.f/4294967296.f))
 Hit h=trace(o,d,.05f,14000,0,1);if(PLAN>.5f&&h.k!=3&&!inb(&N,o.x,o.y,1)&&(o.x<-300||o.x>300)){h.k=4;h.t=o.z/-d.z;}*depth=h.k?h.t:1e6f;if(!h.k)return sky(d);V p=add(o,mul(d,h.t));
 if(h.k==4){float dep=-hz(&N,p.x,p.y);int in=inb(&N,p.x,p.y,1);if(!in)dep=p.x<0?9:5;int lag=in&&p.x>150;float open=in?ss(.2f,4,dep)*(lag?.25f:1):(p.x>0&&p.y<1700?.35f:1);float fp=pa*h.t;float a1=1-ss(.10f,.7f,fp),a2=1-ss(.6f,4.f,fp),a3=1-ss(4,22.f,fp);
  float x=p.x*.94f+p.y*.34f,y=-p.x*.34f+p.y*.94f;V n=v(0,0,1);
#define WV(X,Y) (fb(X,Y))
  {float u=x/19+1.1f*fb(x*.01f,y*.012f),w=y/52;float a=WV(u,w);n.x-=(WV(u+.06f,w)-a)*1.5f*open*a3;n.y-=(WV(u,w+.06f)-a)*.9f*open*a3;u=x/3.6f+2;w=y/8.5f;a=WV(u,w);n.x-=(WV(u+.08f,w)-a)*1.15f*(.35f+.65f*open)*a2;n.y-=(WV(u,w+.08f)-a)*.8f*(.35f+.65f*open)*a2;u=x/.7f;w=y/1.2f;a=WV(u,w);n.x-=(WV(u+.1f,w)-a)*.5f*a1;n.y-=(WV(u,w+.1f)-a)*.4f*a1;}
  n=nrm(n);V r=sub(d,mul(n,2*dot(d,n)));if(r.z<.01f)r.z=.01f;r=nrm(r);Hit g=trace(add(p,v(0,0,.03f)),r,.05f,1500,0,1);V rc;if(!g.k||g.k==4){rc=sky(r);float sp=fmaxf(0,dot(r,SUN));rc=add(rc,mul(SUNC,powf(sp,420)*5.f+powf(sp,60)*.35f));}else{Mt m=surf(add(p,v(0,0,.03f)),r,&g,pa*2);V q=add(add(p,mul(r,g.t)),mul(m.n,.1f));rc=had(m.a,add(mul(SUNC,fmaxf(0,dot(m.n,SUN))*lit(q,m.n,.5f,.5f)),mul(amb0(m.n),.8f)));rc=fog(rc,r,g.t,p);}
  float f=.022f+.978f*powf(1-cl(-dot(d,n),0,1),5);V body=mix(v(.17f,.21f,.165f),v(.030f,.098f,.105f),ss(0,1.9f,dep));body=mix(body,v(.016f,.052f,.070f),ss(1.8f,6,dep));body=mul(body,1.5f);V c=mix(body,rc,f);if(PLAN>.5f)c=mul(mix(v(.26f,.34f,.30f),mix(v(.07f,.20f,.22f),v(.030f,.095f,.125f),ss(1.6f,6,dep)),ss(0,1.8f,dep)),1.35f);
  // white water: swash at the edge, two lines of breakers, and round the rocks
  float fo=0;if(in){float nz=fb(p.x*.45f,p.y*.45f),n3=fb(p.x*1.7f,p.y*1.7f),ln=fb(p.x*.035f+3,p.y*.022f);float d2=dep+.35f*(ln-.5f)*2;float lace=ss(.42f,.60f,n3*.55f+nz*.45f);if(!lag&&p.x<-40-.0f*p.y){fo=ss(.42f,.05f,d2)*(.35f+.65f*lace);fo=fmaxf(fo,ss(.24f,.0f,fabsf(d2-.95f))*lace*ss(.40f,.55f,fb(p.x*.02f,p.y*.017f+9))*1.0f);fo=fmaxf(fo,ss(.22f,.0f,fabsf(d2-1.75f))*lace*ss(.46f,.58f,fb(p.x*.014f+5,p.y*.014f)));}
   else fo=ss(.16f,.02f,dep)*lace*.7f;
   if(p.x<-236){float gg=fmaxf(fmaxf(hz(&N,p.x-4,p.y),hz(&N,p.x+5,p.y)),fmaxf(hz(&N,p.x,p.y-4),hz(&N,p.x,p.y+5)));fo=fmaxf(fo,ss(-.1f,.9f,gg)*ss(.36f,.52f,nz*.5f+n3*.5f));}}
  else if(p.x<-300)fo=ss(.70f,.76f,fb(p.x*.03f,p.y*.018f))*ss(.5f,.62f,fb(p.x*.3f,p.y*.3f))*.7f*ss(900,300,h.t);
  if(fo>.01f){V fc=had(v(.80f,.82f,.82f),add(mul(SUNC,fmaxf(0,SUN.z)*lit(add(p,v(0,0,.1f)),n,.5f,.5f)),v(.62f,.72f,.92f)));c=mix(c,fc,fo*.92f);}
  return PLAN>.5f?c:fog(c,d,h.t,o);}
 Mt m=surf(o,d,&h,pa);V gn=m.n;V q=add(p,mul(gn,.04f+h.t*.0004f));if(h.k==1)q.z=fmaxf(q.z,hz(&N,q.x,q.y)+.02f);
 float nl=dot(m.n,SUN);V c=v(0,0,0);float s=lit(q,m.n,RN,RN);if(m.tr>0){float w=fabsf(nl);c=mul(SUNC,s*(nl>0?w:w*m.tr));}else if(nl>0)c=mul(SUNC,s*nl);
 {V r=hemi(m.n,RN,RN);Hit g=trace(q,r,.05f,500,0,0);V L;if(!g.k){r.z=fabsf(r.z);L=mul(sky(r),.92f);}else if(g.k==4)L=v(.30f,.38f,.46f);else{Mt b=surf(q,r,&g,pa*8+.02f);V w=add(add(q,mul(r,g.t)),mul(b.n,.08f));float bl=dot(b.n,SUN);L=mul(amb0(b.n),.42f);if(bl>0)L=add(L,mul(SUNC,bl*lit(w,b.n,RN,RN)));L=had(b.a,L);}c=add(c,L);}
 c=had(c,m.a);if(m.gl<0)c=mul(m.a,7.f);else if(m.gl>0){V r=sub(d,mul(m.n,2*dot(d,m.n)));if(r.z>.0f){float f=.03f+.97f*powf(1-cl(-dot(d,m.n),0,1),5);V k=sky(r);k=add(k,mul(SUNC,powf(fmaxf(0,dot(r,SUN)),90)*.8f*s));c=add(mul(c,1-f*m.gl),mul(k,f*m.gl*.9f));}}return PLAN>.5f?c:fog(c,d,h.t,o);}
void render(const float*pos,const float*look,float fov,int W,int H,int spp,float*rgb,float*dep){V o=v(pos[0],pos[1],pos[2]),f=nrm(sub(v(look[0],look[1],look[2]),o)),r=nrm(cross(f,v(0,0,1))),u=cross(r,f);float k=tanf(fov*.5f*3.14159265f/180);float pa=2*k/H;
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){V s=v(0,0,0);float D=0;for(int n=0;n<spp;n++){uint32_t sd_=hs(hs(i+j*8191)+n*7919),*sd=&sd_;float a=RN,b=RN;float X=((i+a)-W*.5f)*2/H*k,Y=(H*.5f-(j+b))*2/H*k;V d=nrm(add(f,add(mul(r,X),mul(u,Y))));float t;V c=shade(o,d,pa,sd,&t);c.x=fminf(c.x,6);c.y=fminf(c.y,6);c.z=fminf(c.z,6);s=add(s,c);if(!n||t<D)D=t;}
  float*q=rgb+((long)j*W+i)*3;q[0]=s.x/spp;q[1]=s.y/spp;q[2]=s.z/spp;dep[(long)j*W+i]=D;}}
// straight down (or tilted by the caller's axes): plan pictures. up = direction of the top of the page
void plan(float cx,float cy,float ux,float uy,float wm,int W,int H,int spp,float*rgb){float px=wm/W;V rt=v(uy,-ux,0);
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){V s=v(0,0,0);for(int n=0;n<spp;n++){uint32_t sd_=hs(hs(i+j*8191)+n*7919),*sd=&sd_;float a=RN,b=RN;float X=(i+a-W*.5f)*px,Y=(H*.5f-(j+b))*px;V o=v(cx+rt.x*X+ux*Y,cy+rt.y*X+uy*Y,600);float t;s=add(s,shade(o,v(.0001f,.0001f,-1),px/600,sd,&t));}float*q=rgb+((long)j*W+i)*3;q[0]=s.x/spp;q[1]=s.y/spp;q[2]=s.z/spp;}}
float ztop(float x,float y){Hit h=trace(v(x,y,500),v(.0001f,.0001f,-1),.05f,1000,0,0);return 500-h.t;}
float zg(float x,float y){return hz(&N,x,y);}
float vis(const float*a,const float*b){V o=v(a[0],a[1],a[2]),d=sub(v(b[0],b[1],b[2]),o);float L=sqrtf(dot(d,d));d=mul(d,1/L);Hit h=trace(o,d,.5f,L-.5f,0,0);return h.k?h.t:-1;}

// ---- light for the game: what falls on a spot from everywhere but the sun (the sky, and light off sunlit sand and stone)
void irr(const float*P,const float*Nn,int n,int spp,float*out){
 #pragma omp parallel for schedule(dynamic,64)
 for(int i=0;i<n;i++){V p=v(P[i*3],P[i*3+1],P[i*3+2]),m=v(Nn[i*3],Nn[i*3+1],Nn[i*3+2]),c=v(0,0,0);uint32_t sd_=hs(i*7919+13),*sd=&sd_;V q=add(p,mul(m,.12f));
  for(int k=0;k<spp;k++){V r=hemi(m,(k+RN)/spp,RN);Hit g=trace(q,r,.05f,500,0,0);V L;if(!g.k){r.z=fabsf(r.z);L=mul(sky(r),.92f);}else if(g.k==4)L=v(.30f,.38f,.46f);else{Mt b=surf(q,r,&g,.05f);V w=add(add(q,mul(r,g.t)),mul(b.n,.08f));float bl=dot(b.n,SUN);L=mul(amb0(b.n),.42f);if(bl>0)L=add(L,mul(SUNC,bl*lit(w,b.n,RN,RN)));L=had(b.a,L);}c=add(c,L);}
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
