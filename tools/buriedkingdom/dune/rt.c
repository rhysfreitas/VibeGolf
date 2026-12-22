// The Buried Kingdom still renderer: a ray tracer over the course's height map (near .5 m, far 8 m) and a triangle soup (ruins, statues, palms)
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
static int16_t*MK;static uint8_t*KN,*KF;static float*SK;static int SW,SH;static V SUN;static float SROT;static V SUNC={5.3f,4.75f,3.95f};static float PLAN=0;
I V sky(V d){float u=fr(atan2f(d.x,d.y)/6.2831853f+SROT),w=acosf(cl(d.z,-1,1))/3.14159265f;if(w>.499f)w=.499f;float x=u*SW-.5f,y=w*SH-.5f;if(y<0)y=0;float fx=floorf(x),fy=floorf(y);int i=((int)fx+SW)%SW,j=fy,i1=(i+1)%SW,j1=j+1<SH?j+1:j;x-=fx;y-=fy;float*a=SK+(j*SW+i)*3,*b=SK+(j*SW+i1)*3,*c=SK+(j1*SW+i)*3,*e=SK+(j1*SW+i1)*3;V r=v(0,0,0);float A=(1-x)*(1-y),B=x*(1-y),C=(1-x)*y,D=x*y;r.x=a[0]*A+b[0]*B+c[0]*C+e[0]*D;r.y=a[1]*A+b[1]*B+c[1]*C+e[1]*D;r.z=a[2]*A+b[2]*B+c[2]*C+e[2]*D;
 float hzn=expf(-fmaxf(0,d.z)*13.f)*1.05f;float sd=powf(fmaxf(0,dot(nrm(v(d.x,d.y,0)),nrm(v(SUN.x,SUN.y,0)))),3);r=had(r,v(1.75f,1.95f,1.95f));return mix(r,add(v(1.30f,1.48f,1.68f),mul(v(.45f,.32f,.12f),sd)),hzn*.85f);}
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
// limestone: level beds, joints, scans laid on three ways
static V limest(V p,V n,float fp,V*bn){float ax=fabsf(n.x),ay=fabsf(n.y),al=ax>ay?p.y:p.x;float w=ss(.35f,.65f,1-n.z);V A=tx(0,al,p.z+40,13,fp),B=tx(1,al+3,p.z*1.0f+11,21,fp),C=tx(2,p.x,p.y,9,fp),D=tx(0,al,p.z,3.1f,fp);float q=ss(.40f,.60f,fb(al*.035f+3,p.z*.05f));V c=mix(A,B,q);float g=dot(c,v(.35f,.5f,.15f)),gc=dot(C,v(.35f,.5f,.15f));
 V wall=mix(v(g,g,g),c,.42f);wall=v(powf(wall.x,.72f),powf(wall.y,.72f),powf(wall.z,.72f));float d=dot(D,v(.35f,.5f,.15f));wall=mul(wall,mixf(1,.80f+.42f*d,ss(.05f,.012f,fp)));
 float zz=p.z+1.4f*(fb(p.x*.013f,p.y*.013f)-.5f)*2;int b=(int)floorf(zz/2.3f);float hb=hf(b,5),hb2=hf(b,9);float th=fr(zz/2.3f);V bed=mix(v(1.02f,.93f,.80f),v(1.10f,1.06f,.98f),hb);bed=mix(bed,v(.92f,.74f,.54f),ss(.74f,.86f,hb2)*.8f);bed=mix(bed,v(.70f,.62f,.55f),ss(.93f,.96f,hf(b,21))*.7f);wall=had(wall,bed);wall=mul(wall,1-.34f*ss(.10f,.0f,th)-.10f*ss(.5f,.45f,fabsf(fr(zz*1.7f)-.5f)));
 float st=ss(.58f,.80f,fb(al*.33f,p.z*.03f))*ss(.4f,.65f,fb(al*.05f+9,p.z*.05f));wall=mix(wall,had(wall,v(.56f,.44f,.35f)),st*.75f);
 V top=mul(v(.86f,.80f,.68f),.45f+1.35f*gc);top=mul(top,.80f+.35f*fb(p.x*.12f,p.y*.12f));float jn=ss(.03f,0,fabsf(fb(p.x*.07f+5,p.y*.07f)-.5f));top=mul(top,1-.35f*jn);float dr=ss(.46f,.64f,fb(p.x*.10f+2,p.y*.10f+7));top=mix(top,v(.76f,.61f,.41f),dr*.75f);
 *bn=v((g-.45f)*1.2f*w,(d-.4f)*.3f*w,0);return mul(mix(top,wall,w),.86f);}
static V blocks(V p,V n,float fp,float bh,float bw,V tint,float*bmp){float ax=fabsf(n.x)>fabsf(n.y)?p.y:p.x;float u,w;if(n.z>.7f){u=p.x;w=p.y;bh=3.1f;bw=4.4f;}else{u=ax;w=p.z;}int r=(int)floorf(w/bh);float uu=u/bw+.5f*(r&1)+.23f*hf(r,3);int c=(int)floorf(uu);float fx=fabsf(fr(uu)-.5f)*bw,fy=fabsf(fr(w/bh)-.5f)*bh;float e=fmaxf(fx-(bw*.5f-.09f),fy-(bh*.5f-.07f));float far=ss(.10f,.6f,fp);float j=ss(-.06f,.05f,e)*(1-far);float h=hf(r*7+c,c*3+1);V t=tx(4,u,w,3.7f,fp);float g=dot(t,v(.35f,.5f,.15f)),gr=dot(tx(2,u,w,5.3f,fp),v(.35f,.5f,.15f));V col=mul(tint,(.50f+.85f*g)*(.72f+.7f*gr)*(.80f+.34f*h));col=mul(col,.85f+.3f*fb(u*.09f,w*.09f));*bmp=(1-j)*.7f+.3f*g;return mul(col,1-.52f*j);}
static Mt ground(V p,V n,float t,float fp,int near){Mt m;m.gl=0;m.tr=0;int k;float fF=-30,fG=-30,fB=-30,fT=-30;if(near){float jx=1.2f*(vn(p.x*1.3f,p.y*1.3f)-.5f),jy=1.2f*(vn(p.x*1.3f+40,p.y*1.3f)-.5f);int i=cl((p.x+jx-N.x0)/N.r+.5f,0,N.w-1),j=cl((p.y+jy-N.y0)/N.r+.5f,0,N.h-1);k=KN[(long)j*N.w+i];if(k==2||k==5||k==4||k==6){i=cl((p.x-N.x0)/N.r+.5f,0,N.w-1);j=cl((p.y-N.y0)/N.r+.5f,0,N.h-1);k=KN[(long)j*N.w+i];}fF=mk(p.x,p.y,0);fG=mk(p.x,p.y,1);fB=mk(p.x,p.y,2);fT=mk(p.x,p.y,3);}
 else{int i=(p.x-F.x0)/F.r,j=(p.y-F.y0)/F.r;i=cl(i,0,F.w-1);j=cl(j,0,F.h-1);k=KF[(long)j*F.w+i];if(p.z<8&&p.x>40&&p.x<230)k=3;if(p.x<-160&&p.z<8&&p.x>-420)k=3;if(k!=3)k=(1-n.z>.20f||(k==1&&vn(p.x*.013f,p.y*.013f)>.45f))?1:0;}
 float sl=1-n.z;V bn=v(0,0,0),c;
 // sand
 float n1=fb(p.x*.02f,p.y*.02f),n2=fb(p.x*.31f,p.y*.31f);V sand=mix(v(.80f,.555f,.300f),v(.90f,.690f,.425f),n1);sand=mix(sand,v(.88f,.75f,.55f),ss(.5f,.72f,fb(p.x*.007f+4,p.y*.007f))*.6f);float sg=dot(tx(3,p.x,p.y,7.3f,fp),v(.35f,.5f,.15f));sand=mul(sand,(.90f+.18f*n2)*(.80f+.42f*sg)*.85f);
 float rp=0;{float wa=p.x*1.f+5.5f*fb(p.x*.045f,p.y*.022f)+1.2f*vn(p.x*.22f,p.y*.13f);float f1=1-ss(.035f,.12f,fp),f2=1-ss(.5f,2.2f,fp);float st=ss(.42f,.25f,sl);float a=sinf(wa*6.2832f/.42f),b=sinf((wa+3*fb(p.x*.02f,p.y*.02f))*6.2832f/6.5f);rp=(.19f*a*f1*ss(.25f,.6f,fb(p.x*.06f,p.y*.06f+3)+.15f)+.085f*b*f2)*st;bn.x=-rp;bn.y=.25f*rp;sand=mul(sand,1+.09f*a*f1*st);
  if(sl>.09f&&n.x>.2f){float av=fb(p.y*.33f+p.z*.02f,p.z*.035f);sand=mul(sand,.92f+.16f*av);bn.y+=(av-.5f)*.22f*(1-ss(.5f,2,fp));bn.x=0;}}
 c=sand;
 if(k==1){V b2;V L=limest(p,n,fp,&b2);float s=ss(.10f,.24f,sl+.16f*(n2-.5f));V sh=mix(sand,L,mixf(.62f,1,s));c=sh;bn=v(b2.x*fabsf(n.y)*.8f,-b2.x*fabsf(n.x)*.8f,b2.y);}
 else if(k==2||k==5){float bp;V tint=k==5?v(1.02f,.985f,.90f):v(.93f,.78f,.565f);c=blocks(p,n,fp,k==5?1.6f:1.45f,k==5?3.2f:2.3f,tint,&bp);if(k==5)c=mix(c,v(.86f,.82f,.73f),.55f);if(n.z>.75f){float d=ss(.38f,.58f,fb(p.x*.13f,p.y*.13f)+.12f*(n2-.5f));c=mix(c,sand,d*.88f);}bn=v(0,0,(bp-.6f)*.4f);}
 else if(k==4){if(sl<.25f){float s=(p.x*.9f-p.y*.4359f),q=(p.x*.4359f+p.y*.9f);float gx=fabsf(fr(s/4.2f)-.5f)*4.2f,gy=fabsf(fr(q/6.3f+.5f*(((int)floorf(s/4.2f))&1))-.5f)*6.3f;float tr=fmaxf(ss(1.92f,2.0f,gx),ss(2.97f,3.05f,gy))*(1-ss(.3f,1.2f,fp));float gc=dot(tx(2,p.x,p.y,8,fp),v(.35f,.5f,.15f));c=mul(v(.93f,.885f,.785f),(.55f+.95f*gc)*(.88f+.2f*hf((int)floorf(s/4.2f),(int)floorf(q/6.3f))));c=mul(c,1-.42f*tr);float d=ss(.44f,.62f,fb(p.x*.10f+3,p.y*.10f)+.15f*(n2-.5f));c=mix(c,sand,d*.85f);}
  else{float al=fabsf(n.x)>fabsf(n.y)?p.y:p.x;float ct=fr(p.z/2.6f);float gc=dot(tx(1,al,p.z,14,fp),v(.35f,.5f,.15f));c=mul(v(.96f,.90f,.78f),.62f+.55f*gc);c=mul(c,1-.38f*ss(.09f,.0f,ct));float tm_=fr((al*.55f+p.z)*1.35f);c=mul(c,1-.13f*ss(.35f,.0f,tm_)*(1-ss(.1f,.4f,fp)));int bb=(int)floorf(al/6.f+.4f*hf((int)floorf(p.z/2.6f),4));c=mul(c,.86f+.22f*hf(bb,(int)floorf(p.z/2.6f)));c=mix(c,had(c,v(.72f,.55f,.40f)),ss(.55f,.8f,fb(al*.21f,p.z*.02f))*.7f);bn=v(0,0,(tm_-.5f)*.3f*(1-ss(.1f,.4f,fp)));}}
 else if(k==3){float U=p.x*.9928f+p.y*.1197f,W=-p.x*.1197f+p.y*.9928f;int a=(int)floorf(U/23),b=(int)floorf(W/31+.5f*(a&1));float h=hf(a*3+1,b*7+2);float e=fmaxf(fabsf(fr(U/23)-.5f)*23,fabsf(fr(W/31+.5f*(a&1))-.5f)*31-4);float g=tx(5,p.x,p.y,2.9f,fp).y;c=h<.55f?v(.105f,.185f,.045f):h<.8f?v(.17f,.225f,.06f):v(.47f,.40f,.16f);c=mul(c,(.45f+1.1f*g)*(.8f+.4f*n2));float rw=ss(.3f,.7f,fabsf(fr(U/1.6f)-.5f)*2);c=mul(c,mixf(1,.72f+.4f*rw,1-ss(.2f,.9f,fp)));c=mix(c,v(.33f,.25f,.15f),ss(10.7f,11.2f,e)*.8f);}
 else if(k==6){float g=dot(tx(2,p.x,p.y,6,fp),v(.35f,.5f,.15f));c=mix(mul(v(.83f,.70f,.50f),.6f+.8f*g),sand,ss(.35f,.6f,fb(p.x*.12f,p.y*.12f)));}
 // turf and its edges
 if(near&&fmaxf(fmaxf(fF,fG),fmaxf(fB,fT))>-16){float tA=tx(5,p.x,p.y,1.7f,fp).y,tB=tx(5,p.x+.2f,p.y,.43f,fp).y,tC=tx(5,p.x,p.y,9.1f,fp).y;float nr=ss(.05f,.008f,fp);float bl=mixf(1,.30f+tB*1.4f,nr)*mixf(1,.62f+tA*.76f,ss(.12f,.02f,fp))*(.86f+.28f*tC);
  V rough=mul(mix(v(.165f,.215f,.055f),v(.335f,.300f,.115f),ss(.38f,.66f,fb(p.x*.17f+5,p.y*.17f))),(.42f+1.15f*tA)*(.8f+.4f*n2)*mixf(1,.55f+tB*.9f,nr));
  float mw=ss(-.12f,.12f,sinf((p.x*.86f+p.y*.5f)*3.14159f/6.2f)),mw2=ss(-.1f,.1f,sinf((p.x*-.7f+p.y*.72f)*3.14159f/6.2f));V fair=mul(mix(v(.092f,.175f,.036f),v(.132f,.226f,.050f),mw),mixf(.95f,1.05f,mw2)*bl*(.9f+.2f*n2));
  V grn=mul(mix(v(.155f,.275f,.070f),v(.178f,.305f,.080f),ss(-.1f,.1f,sinf(p.x*3.14159f/1.5f))),(.93f+.14f*tA)*mixf(1,.62f+tB*.76f,nr));
  float hard=(k==2||k==4||k==6)?1:0;float ed=mixf(6.2f,1.6f,hard);float tE=fmaxf(fmaxf(fF+ed,fG+ed),fT+1.5f)+(hard>.5f?1.4f:5.5f)*(fb(p.x*.33f,p.y*.33f)-.5f)*2+.9f*(vn(p.x*3,p.y*3)-.5f);float w=ss(-.8f,.8f,tE)*(1-ss(.42f,.62f,sl));float tuf=ss(.52f,.62f,fb(p.x*1.1f+9,p.y*1.1f))*ss(-7,-1,tE)*(1-ss(.3f,.5f,sl))*.7f;
  c=mix(c,rough,fmaxf(w,tuf*(1-hard)));float aa=fmaxf(fp,.03f);float ste=1-ss(.46f,.60f,sl);float cut=ss(-aa,aa,fF)*ste;c=mix(c,fair,cut);c=mix(c,mul(fair,1.12f),ss(-aa,aa,fG+2.6f)*ste);float gr=ss(-aa,aa,fG);c=mix(c,grn,gr);float te=ss(-aa,aa,fT);c=mix(c,mul(fair,1.05f),te);
  float bk=ss(-aa,aa,fB);V bs=mul(v(.93f,.80f,.585f),.92f+.12f*fb(p.x*2.2f,p.y*2.2f));c=mix(c,v(.05f,.075f,.02f),ss(-.55f,-.08f,fB)*(1-bk)*.75f*w);c=mix(c,bs,bk);float al=fmaxf(w,cut);bn=mul(bn,1-al);if(nr>0){bn.x+=(tB-.4f)*.5f*nr*al*(1-gr*.7f);bn.y+=(tA-.4f)*.5f*nr*al*(1-gr*.7f);}if(bk>.5f)bn=v(.10f*sinf(p.x*9+p.y*5+2*n2)*nr,0,0);}
 m.a=v(c.x*.86f,c.y*.86f,c.z*.86f);m.n=nrm(add(n,bn));return m;}
static V gnorm(HF*f,V p,float e){float x=hz(f,p.x-e,p.y)-hz(f,p.x+e,p.y),y=hz(f,p.x,p.y-e)-hz(f,p.x,p.y+e);return nrm(v(x,y,2*e));}
static Mt surf(V o,V d,Hit*h,float pa){V p=add(o,mul(d,h->t));float fp=pa*h->t;Mt m;if(h->k==1){V n=gnorm(&N,p,fmaxf(.38f,fp*.8f));m=ground(p,n,h->t,fp/fmaxf(.25f,fabsf(dot(n,d))),1);return m;}
 if(h->k==2){V n=gnorm(&F,p,fmaxf(7,fp));m=ground(p,n,h->t,fp/fmaxf(.25f,fabsf(dot(n,d))),0);return m;}
 int i=h->id;float*q=TN+i*9;float a=1-h->u-h->w;V n=nrm(v(q[0]*a+q[3]*h->u+q[6]*h->w,q[1]*a+q[4]*h->u+q[7]*h->w,q[2]*a+q[5]*h->u+q[8]*h->w));V gn=nrm(cross(TR[i].e1,TR[i].e2));if(dot(gn,d)>0)gn=mul(gn,-1);if(dot(n,gn)<0)n=mul(n,-1);float*c=TC+i*3;int k=TM[i];m.gl=0;m.tr=0;m.n=n;V al=v(c[0],c[1],c[2]);
 if(k==0){m.a=al;}                                              // plain
 else if(k==1){float bp;m.a=blocks(p,n,fp,1.5f,2.6f,al,&bp);}     // masonry
 else if(k==2){V b2;m.a=had(limest(p,n,fp,&b2),v(al.x*1.05f,al.y*1.05f,al.z*1.05f));m.n=nrm(add(n,v(b2.x*fabsf(n.y)*.6f,-b2.x*fabsf(n.x)*.6f,b2.y*.6f)));} // carved from the living rock
 else if(k==3){m.a=al;m.tr=.55f;}                                 // leaf
 else if(k==4){float g=dot(tx(2,p.x+p.z,p.y+p.z*.5f,4.1f,fp),v(.35f,.5f,.15f));m.a=mul(al,(.5f+1.0f*g)*(.86f+.28f*fb(p.x*.3f+p.y*.2f,p.z*.4f)));}   // weathered stone
 else if(k==5){float u=(fabsf(n.x)*p.y*1+fabsf(n.y)*p.x)*1.18f;V r=tx(6,u,-p.z,26,fp);float g=dot(tx(2,u,p.z,5.1f,fp),v(.35f,.5f,.15f));float bp;V b2;V b=had(limest(p,n,fp,&b2),mul(al,1.12f));bp=0;(void)bp;float bg=dot(b,v(.35f,.5f,.15f));b=mix(b,mul(v(1.06f,.99f,.86f),bg),.55f);m.a=mul(b,(1-.5f*(1-r.x)));V pt=r.y<.33f?v(.62f,.24f,.12f):r.y<.66f?v(.20f,.40f,.46f):v(.72f,.52f,.18f);m.a=mix(m.a,mul(pt,.5f+g),r.z*.62f*ss(.33f,.60f,fb(u*.12f,p.z*.12f)));} // carved relief with traces of paint
 else if(k==6){float g=.75f+.5f*vn(p.x*2,p.z*2);m.a=mul(al,g);m.tr=.25f;}   // canvas
 else m.a=al;return m;}
static V fog(V c,V d,float t,V o){float de=1.f/8200;float f=1-expf(-t*de*expf(-fmaxf(0,o.z+d.z*t*.5f-60)/600));V h=sky(v(d.x,d.y,.015f));h=mul(h,.92f);return mix(c,h,f*.92f);}
I float lit(V p,V n,float r1,float r2){V s=SUN;V a=nrm(cross(s,v(0,0,1))),b=cross(s,a);float q=.008f*sqrtf(r1),w=6.2832f*r2;s=nrm(add(s,add(mul(a,q*cosf(w)),mul(b,q*sinf(w)))));Hit h=trace(p,s,.02f,900,1,0);return h.k?0:1;}
I V amb0(V n){return mul(mix(v(.74f,.55f,.34f),v(.50f,.66f,.95f),.5f+.5f*n.z),1.f);}
static V hemi(V n,float a,float b){float r=sqrtf(a),t=6.2832f*b;V u=nrm(cross(fabsf(n.z)<.9f?v(0,0,1):v(1,0,0),n)),w=cross(n,u);return nrm(add(add(mul(u,r*cosf(t)),mul(w,r*sinf(t))),mul(n,sqrtf(1-a))));}
static V shade(V o,V d,float pa,uint32_t*sd,float*depth){
#define RN (*sd=hs(*sd+0x9e3779b9u),(*sd)*(1.f/4294967296.f))
 Hit h=trace(o,d,.05f,14000,0,1);*depth=h.k?h.t:1e6f;if(!h.k)return sky(d);V p=add(o,mul(d,h.t));
 if(h.k==4){float k=.05f*ss(.8f,.05f,pa*h.t)+.012f;V n=nrm(v((fb(p.x*.35f,p.y*.35f)-fb(p.x*.35f+.3f,p.y*.35f))*k*22,(fb(p.x*.35f,p.y*.35f)-fb(p.x*.35f,p.y*.35f+.3f))*k*22,1));V r=sub(d,mul(n,2*dot(d,n)));if(r.z<.01f)r.z=.01f;r=nrm(r);Hit g=trace(add(p,v(0,0,.03f)),r,.05f,3000,0,1);V rc;if(!g.k)rc=sky(r);else{Mt m=surf(add(p,v(0,0,.03f)),r,&g,pa*2);V q=add(add(p,mul(r,g.t)),mul(m.n,.1f));rc=had(m.a,add(mul(SUNC,fmaxf(0,dot(m.n,SUN))*lit(q,m.n,.5f,.5f)),mul(amb0(m.n),.8f)));rc=fog(rc,r,g.t,p);}
  float f=.025f+.975f*powf(1-cl(-dot(d,n),0,1),5);float dep=-hz(&N,p.x,p.y);if(!inb(&N,p.x,p.y,1))dep=5;V body=mix(v(.18f,.20f,.13f),v(.030f,.105f,.105f),ss(0,2.6f,dep));body=mul(body,1.6f);V c=mix(body,rc,f);if(PLAN>.5f)c=v(.10f,.26f,.28f);return fog(c,d,h.t,o);}
 Mt m=surf(o,d,&h,pa);V gn=m.n;V q=add(p,mul(gn,.04f+h.t*.0004f));if(h.k==1)q.z=fmaxf(q.z,hz(&N,q.x,q.y)+.02f);
 float nl=dot(m.n,SUN);V c=v(0,0,0);float s=lit(q,m.n,RN,RN);if(m.tr>0){float w=fabsf(nl);c=mul(SUNC,s*(nl>0?w:w*m.tr));}else if(nl>0)c=mul(SUNC,s*nl);
 {V r=hemi(m.n,RN,RN);Hit g=trace(q,r,.05f,500,0,0);V L;if(!g.k){r.z=fabsf(r.z);L=mul(sky(r),.62f);}else if(g.k==4)L=v(.25f,.35f,.42f);else{Mt b=surf(q,r,&g,pa*8+.02f);V w=add(add(q,mul(r,g.t)),mul(b.n,.08f));float bl=dot(b.n,SUN);L=mul(amb0(b.n),.42f);if(bl>0)L=add(L,mul(SUNC,bl*lit(w,b.n,RN,RN)));L=had(b.a,L);}c=add(c,L);}
 c=had(c,m.a);return PLAN>.5f?c:fog(c,d,h.t,o);}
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
  for(int k=0;k<spp;k++){V r=hemi(m,(k+RN)/spp,RN);Hit g=trace(q,r,.05f,500,0,0);V L;if(!g.k){r.z=fabsf(r.z);L=mul(sky(r),.62f);}else if(g.k==4)L=v(.25f,.35f,.42f);else{Mt b=surf(q,r,&g,.05f);V w=add(add(q,mul(r,g.t)),mul(b.n,.08f));float bl=dot(b.n,SUN);L=mul(amb0(b.n),.42f);if(bl>0)L=add(L,mul(SUNC,bl*lit(w,b.n,RN,RN)));L=had(b.a,L);}c=add(c,L);}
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
