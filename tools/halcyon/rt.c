// Halcyon Ring still renderer (from The Buried Kingdom's): a ray tracer over the course's height map (near .5 m, far 8 m) and a triangle soup (ruins, statues, palms)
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
static void build(HF*f){int w=f->w-1,h=f->h-1;f->nl=0;while(1){int l=f->nl;f->mw[l]=w;f->mh[l]=h;float*m=f->m[l]=f->m[l]?f->m[l]:malloc(4L*w*h);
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
static int GL0=0;void set_tris(const float*P,const float*Nn,const float*C,const uint8_t*M,int n){if(TR){free(TR);free(TN);free(TC);free(TM);free(ND);}NTR=n;TR=malloc(sizeof(Tr)*n);TN=malloc(36L*n);TC=malloc(12L*n);TM=malloc(n);BC=malloc(12L*n);BLo=malloc(12L*n);BHi=malloc(12L*n);ID=malloc(4L*n);ND=malloc(sizeof(Nd)*(2L*n+2));
 for(int i=0;i<n;i++){ID[i]=i;for(int k=0;k<3;k++){float a=P[i*9+k],b=P[i*9+3+k],c=P[i*9+6+k];float l=fminf(a,fminf(b,c)),h=fmaxf(a,fmaxf(b,c));BLo[i*3+k]=l;BHi[i*3+k]=h;BC[i*3+k]=.5f*(l+h);}}
 nn=0;bld(0,n);for(int i=0;i<n;i++){int t=ID[i];const float*p=P+t*9;V a=v(p[0],p[1],p[2]);TR[i].a=a;TR[i].e1=sub(v(p[3],p[4],p[5]),a);TR[i].e2=sub(v(p[6],p[7],p[8]),a);memcpy(TN+i*9,Nn+t*9,36);memcpy(TC+i*3,C+t*3,12);TM[i]=M[t];}
 free(BC);free(BLo);free(BHi);free(ID);}
static float trt(V o,V d,float t0,float tm,int*id,float*bu,float*bv,int any,int clear){*id=-1;if(!NTR)return tm;float ix=1/(fabsf(d.x)<1e-9f?1e-9f:d.x),iy=1/(fabsf(d.y)<1e-9f?1e-9f:d.y),iz=1/(fabsf(d.z)<1e-9f?1e-9f:d.z);int st[64],sp=0;st[sp++]=0;float bt=tm;
 while(sp){int k=st[--sp];Nd*q=ND+k;float a=(q->lo[0]-o.x)*ix,b=(q->hi[0]-o.x)*ix,lo=fminf(a,b),hi=fmaxf(a,b);a=(q->lo[1]-o.y)*iy;b=(q->hi[1]-o.y)*iy;lo=fmaxf(lo,fminf(a,b));hi=fminf(hi,fmaxf(a,b));a=(q->lo[2]-o.z)*iz;b=(q->hi[2]-o.z)*iz;lo=fmaxf(lo,fminf(a,b));hi=fminf(hi,fmaxf(a,b));if(hi<fmaxf(lo,t0)||lo>bt)continue;
  if(q->n){for(int i=q->l;i<q->l+q->n;i++){if(!clear&&(TM[i]==5||TM[i]==6||TM[i]==13))continue;Tr*T=TR+i;V p=cross(d,T->e2);float D=dot(T->e1,p);if(fabsf(D)<1e-12f)continue;float iD=1/D;V s=sub(o,T->a);float u=dot(s,p)*iD;if(u<0||u>1)continue;V r=cross(s,T->e1);float w=dot(d,r)*iD;if(w<0||u+w>1)continue;float t=dot(T->e2,r)*iD;if(t>t0&&t<bt){bt=t;*id=i;*bu=u;*bv=w;if(any)return bt;}}}
  else{st[sp++]=k+1;st[sp++]=q->l;}}
 return bt;}
// ---- textures ----
typedef struct{int n,nl;float*p[12];}Tx;static Tx TX[8];
void set_tex(int k,const float*p,int n){Tx*t=TX+k;t->n=n;t->nl=0;float*q=malloc(12L*n*n);memcpy(q,p,12L*n*n);t->p[0]=q;t->nl=1;int m=n;while(m>1){int h=m/2;float*s=t->p[t->nl-1],*d=malloc(12L*h*h);for(int j=0;j<h;j++)for(int i=0;i<h;i++)for(int c=0;c<3;c++)d[(j*h+i)*3+c]=.25f*(s[((2*j)*m+2*i)*3+c]+s[((2*j)*m+2*i+1)*3+c]+s[((2*j+1)*m+2*i)*3+c]+s[((2*j+1)*m+2*i+1)*3+c]);t->p[t->nl++]=d;m=h;}}
I V tl(Tx*t,int l,float u,float w){int n=t->n>>l;float x=fr(u)*n-.5f,y=fr(w)*n-.5f;float fx=floorf(x),fy=floorf(y);int i=(int)fx&(n-1),j=(int)fy&(n-1),i1=(i+1)&(n-1),j1=(j+1)&(n-1);x-=fx;y-=fy;float*p=t->p[l],*a=p+(j*n+i)*3,*b=p+(j*n+i1)*3,*c=p+(j1*n+i)*3,*d=p+(j1*n+i1)*3;float A=(1-x)*(1-y),B=x*(1-y),C=(1-x)*y,D=x*y;return v(a[0]*A+b[0]*B+c[0]*C+d[0]*D,a[1]*A+b[1]*B+c[1]*C+d[1]*D,a[2]*A+b[2]*B+c[2]*C+d[2]*D);}
I V tx(int k,float x,float y,float sz,float fp){Tx*t=TX+k;float l=log2f(fmaxf(1e-6f,fp/sz*t->n));l=cl(l,0,t->nl-1.01f);int a=l;return mix(tl(t,a,x/sz,y/sz),tl(t,a+1,x/sz,y/sz),l-a);}

#define RR 5000.f
static int16_t*MK;static uint8_t*KN;static V SUN;static V SUNC={5.2f,4.75f,4.15f};static float PLAN=0,YB=0;static int YW0,YW1;
I float circ(float d){return RR-sqrtf(RR*RR-d*d);}
I float alt(V p){float dy=p.y-YB,dz=RR-p.z;return RR-sqrtf(dy*dy+dz*dz);}      // height above the ring's floor
I float arcs(V p){return YB+RR*atan2f(p.y-YB,RR-p.z);}
void init(float*zn,int w,int h,float x0,float y0,float r,int16_t*mk,uint8_t*kn,float*sun,float yb){N.z=zn;N.w=w;N.h=h;N.x0=x0;N.y0=y0;N.r=r;build(&N);MK=mk;KN=kn;SUN=v(sun[0],sun[1],sun[2]);YB=yb;uint32_t s=77;for(int j=0;j<256;j++)for(int i=0;i<256;i++){s=hs(s+i*7+j*131+1);NT[j][i]=s/4294967296.f;}}
void set_plan(float p){PLAN=p;}
// ---- space
I V stars(V d,float pa){float ax=fabsf(d.x),ay=fabsf(d.y),az=fabsf(d.z);int f;float u,w,m;if(ax>=ay&&ax>=az){f=d.x>0;m=ax;u=d.y/m;w=d.z/m;}else if(ay>=az){f=2+(d.y>0);m=ay;u=d.x/m;w=d.z/m;}else{f=4+(d.z>0);m=az;u=d.x/m;w=d.y/m;}
 V c=v(0,0,0);for(int L=0;L<2;L++){float n=L?46:120;float x=(u+1)*n,y=(w+1)*n;int i=x,j=y;uint32_t h=hs(i*7919u+j*104729u+f*1299709u+L*31u);float a=(h&1023)/1023.f,b=((h>>10)&1023)/1023.f,e=((h>>20)&1023)/1023.f;float dx=(x-i-.2f-.6f*a)/n,dy=(y-j-.2f-.6f*b)/n;float r=sqrtf(dx*dx+dy*dy),sz=fmaxf(L?.0011f:.00055f,pa*.75f);float br=(L?ss(.80f,1,e)*2.2f:ss(.62f,1,e)*.55f)*fminf(1,(L?.0011f:.00055f)*1.6f/sz);float s=br*expf(-r*r/(sz*sz)*1.2f);float hu=hf(h,3);c=add(c,mul(mix(v(1,.86f,.70f),v(.72f,.84f,1.05f),hu),s*1.7f));}return c;}
static V ED={-.93f,.34f,-.10f};static float ER=.335f;   // Earth: direction, sine of its radius
static V space(V d,float pa){V b=nrm(v(.35f,.55f,.76f));float q=dot(d,b);float n=fb(d.x*5+d.z*3+20,d.y*5+d.z*2+20),n2=fb(d.x*13+40,(d.y+d.z)*13+40);float band=expf(-q*q*11)*(.35f+1.0f*n)*ss(.30f,.62f,n2+.25f*n);V c=add(v(.006f,.010f,.024f),add(mul(mix(v(.10f,.16f,.36f),v(.36f,.22f,.34f),ss(.4f,.7f,n)),band*.62f),mul(v(.012f,.022f,.055f),n)));c=add(c,stars(d,pa));
 V e=nrm(ED);float k=dot(d,e),s2=1-k*k;if(k>0){float r=sqrtf(fmaxf(0,s2))/ER;if(r<1){float h=sqrtf(1-r*r);V t=mul(sub(d,mul(e,k)),1/ER);V nn=nrm(sub(t,mul(e,h)));V a=nrm(cross(e,v(.3f,.1f,1))),bb=cross(a,e);float U=atan2f(dot(nn,a),-dot(nn,e)),W=dot(nn,bb);float ld=fb(U*2.3f+11,W*2.6f+4)+.35f*(fb(U*9+3,W*9)-.5f);float wx=fb(U*2+31,W*3),cl_=fb(U*3.2f+3*wx+7,W*6+2.2f*wx)+.4f*(fb(U*17+2*wx,W*21)-.5f);V sea=mix(v(.015f,.07f,.20f),v(.03f,.16f,.30f),fb(U*6,W*6));V g=mix(v(.11f,.19f,.06f),v(.42f,.32f,.17f),ss(.35f,.62f,fb(U*5+1,W*5+8)));V col=mix(sea,g,ss(.53f,.57f,ld));col=mix(col,v(.95f,.96f,.98f),ss(.46f,.66f,cl_)*.92f);col=mix(col,v(.9f,.94f,1),ss(.80f,.88f,fabsf(W)));float nl=dot(nn,nrm(v(.60f,-.62f,.52f)));float lt=ss(-.10f,.55f,nl);col=mul(col,1.75f*lt+.006f);float rim=powf(1-h,2.6f);col=mix(col,mul(v(.36f,.62f,1.15f),1.5f*lt),fminf(1,rim*1.1f));return col;}
  float g=expf(-(r-1)*26)+.35f*expf(-(r-1)*7);V t=nrm(sub(d,mul(e,k)));float lt=ss(-.5f,.7f,dot(t,nrm(v(.60f,-.62f,.52f))));c=add(c,mul(v(.24f,.48f,1.05f),g*lt*.8f));}
 float sd=dot(d,SUN);if(sd>.9f){c=add(c,mul(v(1.6f,1.35f,1.05f),.9f*powf(sd,420)+.25f*powf(sd,60)));if(sd>.99985f)c=add(c,v(6,6,5.5f));}return c;}
static const V HZ={.60f,.80f,1.12f};
I V air(V c,V d,float t,float a0,float a1){float de=expf(-fmaxf(0,a0+a1)*.5f/420.f);float f=1-expf(-t*de/7800.f);float s=powf(fmaxf(0,dot(d,SUN)),4);return mix(c,add(HZ,mul(v(.5f,.36f,.14f),s)),f);}
// ---- the roof (0 open, 1 clear glass on ribs, 2 ribs and broad white shades): flat facets across, bulging up from the wall tops
static int ROOF=0;void set_roof(int k){ROOF=k;}I int rsolid(float s,float ax,float fp){float a=fabsf(fr(s/120+.5f)-.5f)*120;if(a<2.6f)return 1;if(ax>447.5f)return 1;if(fabsf(ax-130)<.8f||fabsf(ax-310)<.8f)return 1;float b=fabsf(fr(s/40+.5f)-.5f)*40;if(b<.22f)return 1;
 if(ROOF==2){float w=fabsf(fr(s/240+.5f)-.5f)*240;if(w<18+.095f*ax)return 2;}return 0;}
static float roof(V o,V d,float t0,float tm,V*no,int*what,V*mulc,V*addc){static const double X0[5]={-450,-310,-130,130,310},X1[5]={-310,-130,130,310,450};double oy=o.y-YB,oz=o.z-5000.,best=tm;double T[10];int F[10],n=0;*what=0;
 for(int k=0;k<5;k++){double a0=k==0?320:k==1?414:k==2?450:k==3?450:414,a1=k==0?414:k==1?450:k==2?450:k==3?414:320;double m=(a1-a0)/(X1[k]-X0[k]),k1=-m,k0=5000.-a0+m*X0[k];double q=k0+k1*o.x,A=(double)d.y*d.y+(double)d.z*d.z-k1*k1*d.x*d.x,B=oy*d.y+oz*d.z-q*k1*d.x,C=oy*oy+oz*oz-q*q,D=B*B-A*C;if(D<=0||fabs(A)<1e-12)continue;D=sqrt(D);for(int g=-1;g<2;g+=2){double t=(-B+g*D)/A,x=o.x+t*d.x;if(t>t0&&t<tm&&x>=X0[k]&&x<X1[k]&&n<10){T[n]=t;F[n++]=k;}}}
 for(int i=0;i<n;i++)for(int j=i+1;j<n;j++)if(T[j]<T[i]){double t=T[i];T[i]=T[j];T[j]=t;int f=F[i];F[i]=F[j];F[j]=f;}
 static const float SL[5]={.6714f,.20f,0,-.20f,-.6714f};
 for(int i=0;i<n;i++){V p=add(o,mul(d,T[i]));float s=arcs(p),ax=fabsf(p.x);V up=nrm(v(0,YB-p.y,RR-p.z));V nn=nrm(sub(up,v(SL[F[i]],0,0)));if(dot(nn,d)>0)nn=mul(nn,-1);int w=rsolid(s,ax,0);if(w){*what=w;*no=nn;return T[i];}
  if(mulc){int bay=(int)floorf(s/40);V q=nrm(add(nn,v(.022f*(hf(bay,F[i])-.5f),.022f*(hf(bay,F[i]+9)-.5f),0)));float c=fabsf(dot(q,d)),f=.035f+.75f*powf(1-c,4);V r=sub(d,mul(q,2*dot(d,q)));*addc=add(*addc,had(*mulc,add(mul(v(.26f,.38f,.54f),f),mul(SUNC,.5f*powf(fmaxf(0,dot(r,SUN)),900)))));*mulc=mul(had(*mulc,v(.955f,.97f,.975f)),1-f);}}
 (void)best;return -1;}
typedef struct{float t;int k;int id;float u,w;V p;}Hit;   // 0 space 1 near ground 3 triangle 5 ring floor 6 rim glass 7 rim frame
I int frame_(float s,float h){float a=fabsf(fr(s/120+.5f)-.5f)*120;if(a<3.4f)return 1;if(h>313)return 1;if(a>3.4f&&(fabsf(h-108)<.9f||fabsf(h-212)<.9f))return 1;float b=fabsf(fr(s/40+.5f)-.5f)*40;return b<.55f?1:0;}
static Hit trace(V o,V d,float t0,float tm,int any,int full,int clear){Hit h;h.t=tm;h.k=0;h.id=-1;h.u=h.w=0;float t=hft(&N,o,d,t0,tm);if(t>=0){h.t=t;h.k=1;if(any)return h;}
 int id;float u,w;t=trt(o,d,t0,h.t,&id,&u,&w,any,clear);if(id>=0){h.t=t;h.k=3;h.id=id;h.u=u;h.w=w;if(any)return h;}
 if(full){float oy=o.y-YB,oz=o.z-RR,A=d.y*d.y+d.z*d.z,B=oy*d.y+oz*d.z,C=oy*oy+oz*oz-RR*RR,D=B*B-A*C;
  if(fabsf(d.x)>1e-6f){float tw=((d.x>0?450.f:-450.f)-o.x)/d.x;if(tw>t0&&tw<h.t){V p=add(o,mul(d,tw));float a=alt(p);if(a>-60&&a<320){h.t=tw;h.k=a>0&&frame_(arcs(p),a)?7:6;}else if(a<=-60||a>=320){if(a<1e5f&&!(D>0&&(-B+sqrtf(D))/A<tw))h.t=fminf(h.t,1e5f);}}}
  if(D>0&&A>1e-9f){float tc=(-B+sqrtf(D))/A;if(tc>t0&&tc<h.t){V p=add(o,mul(d,tc));if(fabsf(p.x)<450.5f&&!(p.z<RR&&p.y>N.y0+.6f&&p.y<N.y0+(N.h-1)*N.r-.6f)){h.t=tc;h.k=5;}}}
  if(ROOF&&PLAN<.5f){V n_;int w_;float tr=roof(o,d,t0,h.t,&n_,&w_,0,0);if(tr>0){h.t=tr;h.k=7+w_;h.p=n_;}}}
 return h;}
I float mk(float x,float y,int c){float u=(x-N.x0)/N.r,w=(y-N.y0)/N.r;if(u<0||w<0||u>=N.w-1||w>=N.h-1)return -30;int i=u,j=w;u-=i;w-=j;int16_t*p=MK+((long)j*N.w+i)*4+c;long s=(long)N.w*4;return .01f*((p[0]*(1-u)+p[4]*u)*(1-w)+(p[s]*(1-u)+p[s+4]*u)*w);}
typedef struct{V a,n,e;float tr;int g;}Mt;     // colour, normal, own light, see-through, glass
static V panel(V p,V n,float al,float fp,V*em){float u=fabsf(n.x)>fabsf(n.y)?p.y:p.x,w=al;if(n.z>.7f){u=p.x;w=p.y;}float g=fb(u*.4f,w*.4f)*.10f+fb(u*.05f+3,w*.05f)*.12f;V c=mul(v(.83f,.835f,.84f),.88f+g);float fa=1-ss(.06f,.5f,fp);float a=fabsf(fr(u/6)-.5f)*6,b=fabsf(fr(w/3.2f)-.5f)*3.2f;float j=fmaxf(ss(2.95f,2.985f,a),ss(1.55f,1.585f,b))*fa;c=mul(c,1-.35f*j);c=mul(c,1-.10f*ss(.5f,.8f,fb(u*.9f,w*.10f))*(n.z<.5f));*em=v(0,0,0);return c;}
I V flower(V p,float fp){float a=fb(p.x*.07f+3,p.y*.07f),n=vn(p.x*3.1f,p.y*3.1f),m=vn(p.x*7.7f+3,p.y*7.7f);V g=mul(v(.07f,.13f,.035f),.6f+.9f*m);V c=a<.42f?v(.50f,.36f,.72f):a<.54f?v(.86f,.84f,.80f):a<.64f?v(.82f,.42f,.50f):v(.90f,.66f,.22f);float k=ss(.42f,.62f,n);k=mixf(k,.5f,ss(.1f,.6f,fp));return mix(g,mul(c,.75f),k*.72f);}
static Mt ground(V p,V n,float fp,int fk){Mt m;m.e=v(0,0,0);m.tr=0;m.g=0;float al=p.z-circ(p.y-YB);int i=cl((p.x-N.x0)/N.r+.5f,0,N.w-1),j=cl((p.y-N.y0)/N.r+.5f,0,N.h-1);int k=fk>=0?fk:KN[(long)j*N.w+i];
 if(k==0||k==5){float jx=2.4f*(vn(p.x*.9f,p.y*.9f)-.5f),jy=2.4f*(vn(p.x*.9f+40,p.y*.9f)-.5f);int a=cl((p.x+jx-N.x0)/N.r+.5f,0,N.w-1),b=cl((p.y+jy-N.y0)/N.r+.5f,0,N.h-1);if(fk<0){int q=KN[(long)b*N.w+a];if(q==0||q==5)k=q;}}
 float sl=1-n.z;V bn=v(0,0,0),c;float n2=fb(p.x*.31f,p.y*.31f);float tA=tx(5,p.x,p.y,1.7f,fp).y,tB=tx(5,p.x+.2f,p.y,.43f,fp).y,tC=tx(5,p.x,p.y,9.1f,fp).y;float nr=ss(.05f,.008f,fp);
 if(k==2){m.g=1;m.a=v(.8f,.82f,.84f);m.n=v(0,0,1);return m;}
 if(k==3){m.g=2;m.a=v(0,0,0);m.n=v(0,0,1);return m;}
 int steep=sl>.45f;
 if(k==1||(steep&&k!=4)){V em;c=panel(p,n,al,fp,&em);if(steep&&al<-1.2f){float b=fr((al+1.0f)/10.f);float u=fabsf(n.x)>fabsf(n.y)?p.y:p.x;    // the keel's decks: a shadowed gallery with warm light under each edge
   float gal=ss(.14f,.17f,b)*ss(.62f,.59f,b);float mu=ss(1.38f,1.45f,fabsf(fr(u/3.f)-.5f)*3.f);V in=mix(v(.10f,.125f,.15f),v(.62f,.63f,.64f),mu);c=mix(c,in,gal);float pane=hf((int)floorf(u/3.f),(int)floorf((al+1)/10.f)*7+3);m.e=mul(v(1.25f,.80f,.40f),gal*(1-mu)*(pane>.62f?.55f+.5f*pane:.03f)*ss(.62f,.40f,b));
   float iv=ss(.50f,.66f,fb(u*.16f,al*.035f)+.10f*(vn(u*1.7f,al*1.1f)-.5f))*ss(-30,-6,al+ (0));c=mix(c,mul(v(.075f,.15f,.035f),.5f+1.2f*vn(u*3,al*2.4f)),iv*.92f);m.e=mul(m.e,1-iv);}
  else if(steep&&fk<0&&k!=1){float u=fabsf(n.x)>fabsf(n.y)?p.y:p.x;c=mul(v(.72f,.70f,.65f),.8f+.3f*fb(u*.5f,al*.8f));}
  bn=v(0,0,0);}
 else if(k==4){c=flower(p,fp);if(steep)c=mul(v(.07f,.14f,.035f),.55f+1.1f*vn((p.x+p.y)*2.6f,al*2.6f));bn=v((vn(p.x*2.6f,p.y*2.6f)-.5f)*.9f,(vn(p.x*2.6f+9,p.y*2.6f)-.5f)*.9f,0);}
 else if(k==6){float a=fabsf(fr(p.x/4.8f+.004f*p.y)-.5f)*4.8f,b=fabsf(fr(p.y/4.8f)-.5f)*4.8f;float j_=ss(2.33f,2.37f,fmaxf(a,b))*(1-ss(.1f,.6f,fp));float h=hf((int)floorf(p.x/4.8f+.004f*p.y),(int)floorf(p.y/4.8f));c=mul(v(.76f,.75f,.72f),(.80f+.14f*h+.12f*fb(p.x*.8f,p.y*.8f)));c=mul(c,1-.4f*j_);}
 else{ // parkland: long grass with meadow in it; woodland floor
  V ga=mix(v(.085f,.150f,.040f),v(.150f,.200f,.060f),ss(.36f,.64f,fb(p.x*.045f+5,p.y*.045f)));ga=mix(ga,v(.30f,.27f,.10f),ss(.56f,.74f,fb(p.x*.021f+15,p.y*.021f+3))*.55f);c=mul(ga,(.42f+1.15f*tA)*(.78f+.44f*n2)*mixf(1,.55f+tB*.9f,nr));float fl=ss(.74f,.84f,vn(p.x*7.3f,p.y*7.3f))*ss(.54f,.66f,fb(p.x*.03f+50,p.y*.03f))*(1-ss(.1f,.5f,fp));c=mix(c,v(.75f,.72f,.62f),fl*.38f);
  if(k==5)c=mix(c,mul(v(.075f,.095f,.035f),.5f+1.1f*tA),.85f);bn.x=(tB-.4f)*.7f*nr;bn.y=(tA-.4f)*.7f*nr;}
 float fF=mk(p.x,p.y,0),fG=mk(p.x,p.y,1),fB=mk(p.x,p.y,2),fT=mk(p.x,p.y,3);
 if(k!=4&&k!=1&&!steep&&fmaxf(fmaxf(fF,fG),fmaxf(fB,fT))>-9){float bl=mixf(1,.30f+tB*1.4f,nr)*mixf(1,.62f+tA*.76f,ss(.12f,.02f,fp))*(.88f+.24f*tC);
  V semi=mul(v(.115f,.200f,.046f),bl*(.85f+.3f*n2));float a_=k==9?-.52f:.86f,b_=k==9?.85f:.5f;float mw=ss(-.12f,.12f,sinf((p.x*a_+p.y*b_)*3.14159f/6.f)),mw2=ss(-.1f,.1f,sinf((p.x*-.7f+p.y*.72f)*3.14159f/6.2f));
  V fair=mul(mix(v(.098f,.196f,.036f),v(.142f,.254f,.052f),mw),mixf(.96f,1.04f,mw2)*bl*(.9f+.2f*n2));if(k==9)fair=had(fair,v(.74f,.80f,.86f));
  V grn=mul(mix(v(.165f,.300f,.074f),v(.190f,.335f,.086f),ss(-.1f,.1f,sinf(p.x*3.14159f/1.5f))),(.93f+.14f*tA)*mixf(1,.62f+tB*.76f,nr));
  float aa=fmaxf(fp,.03f);float e1=fmaxf(fmaxf(fF+4,fG+5),fT+2)+1.2f*(vn(p.x*.5f,p.y*.5f)-.5f);if(k==0||k==5)c=mix(c,semi,ss(-.25f,.25f,e1));float cut=ss(-aa,aa,fF);c=mix(c,fair,cut);c=mix(c,mul(fair,1.1f),ss(-aa,aa,fG+2.4f));float gr=ss(-aa,aa,fG);c=mix(c,grn,gr);c=mix(c,mul(fair,1.06f),ss(-aa,aa,fT));
  float bk=ss(-aa,aa,fB);V bs=mul(v(.93f,.91f,.86f),.90f+.12f*fb(p.x*2.2f,p.y*2.2f));c=mix(c,v(.05f,.075f,.02f),ss(-.5f,-.08f,fB)*(1-bk)*.7f);c=mix(c,bs,bk);if(nr>0){bn=v((tB-.4f)*.5f*nr*(1-gr*.7f),(tA-.4f)*.5f*nr*(1-gr*.7f),0);}if(bk>.5f)bn=v(.09f*sinf(p.x*9+p.y*5+2*n2)*nr,0,0);}
 m.a=mul(c,.90f);m.n=nrm(add(n,bn));return m;}
static V gnorm(HF*f,V p,float e){float x=hz(f,p.x-e,p.y)-hz(f,p.x+e,p.y),y=hz(f,p.x,p.y-e)-hz(f,p.x,p.y+e);return nrm(v(x,y,2*e));}
// the rest of the ring, painted
I float node(int i){return (hf(i,77)-.5f)*230;}
static int NP=0;I float nodeP(int i){return node(NP?((i%NP)+NP)%NP:i);}
static Mt ringfloor(V p,float fp){Mt m;m.e=v(0,0,0);m.tr=0;m.g=0;float s=NP?RR*atan2f(p.y,RR-p.z):arcs(p),x=p.x;if(NP&&s<0)s+=RR*6.2831853f;V n=nrm(v(0,YB-p.y,RR-p.z));float q=s/290;int i=(int)floorf(q);float c0=mixf(nodeP(i),nodeP(i+1),q-i);if(!NP)c0=mixf(c0,s>800?71.f:-8.f,ss(500,60,s>800?s-1720:-60-s));
 float kd=48-fabsf(x-c0);float a=fb(x*.011f+9,s*.011f+3),b=fb(x*.028f,s*.028f+8),w=fb(x*.09f,s*.09f);float gx=fr(x/95+.3f*hf((int)floorf(s/160),2)),gy=fr(s/160);
 V c=mix(v(.10f,.17f,.045f),v(.16f,.22f,.07f),ss(.35f,.65f,b));c=mix(c,v(.36f,.32f,.13f),ss(.60f,.70f,a)*.7f);float wd=ss(.50f,.54f,fb(x*.013f+70,s*.013f)+.16f*(w-.5f));float tr=vn(x*.16f,s*.16f);c=mix(c,mul(v(.042f,.078f,.022f),.6f+.9f*tr),wd);
 float lk=ss(.665f,.675f,fb(x*.006f+30,s*.006f+44));c=mix(c,v(.10f,.20f,.30f),lk);
 float ur=ss(.52f,.60f,fb(x*.005f+90,s*.004f+12))*(1-lk);{int I_=(int)floorf(x/26),J_=(int)floorf(s/34);float h=hf(I_*3+1,J_*5+2),ex=fabsf(fr(x/26)-.5f)*26,ey=fabsf(fr(s/34)-.5f)*34;float bx=(h>.45f)*(ex<5+4*h)*(ey<7+6*h);c=mix(c,v(.86f,.86f,.84f),bx*ur);}
 float te=ss(330,334,fabsf(x));float zg=fabsf(fr(s/120)-.5f)*44;float st=fr((fabsf(x)-zg)/32);c=mix(c,mix(v(.80f,.80f,.78f),v(.10f,.17f,.05f),ss(.10f,.14f,st)),te);c=mix(c,v(.84f,.84f,.83f),ss(-3,0,kd)*(1-ss(0,4,kd)));c=mix(c,v(.02f,.03f,.06f),ss(3,8,kd));{float r=fabsf(fr(s/120)-.5f)*120;c=mix(c,v(.8f,.8f,.8f),(kd>4)*(r<4));}
 float dk=fmaxf(wd*.7f,0);n=nrm(add(n,v((tr-.5f)*dk,(vn(x*.16f+40,s*.16f)-.5f)*dk,0)));m.a=c;m.n=n;return m;}
static Mt surf(V o,V d,Hit*h,float pa){V p=add(o,mul(d,h->t));float fp=pa*h->t;Mt m;if(h->k==1){V n=gnorm(&N,p,fmaxf(.3f,fp*.8f));return ground(p,n,fp/fmaxf(.25f,fabsf(dot(n,d))),-1);}
 if(h->k==5)return ringfloor(p,fp);
 m.e=v(0,0,0);m.tr=0;m.g=0;
 if(h->k>=8){m.n=h->p;float s=arcs(p);if(h->k==8){float q=(fr(s/120+.5f)-.5f)*120;if(fabsf(q)<2.6f)m.n=nrm(add(m.n,v(0,q/2.6f*.8f,0)));m.a=v(.86f,.87f,.88f);}
  else{float a=fabsf(fr(s/12)-.5f)*12,b=fabsf(fr(p.x/18)-.5f)*18,j=fmaxf(ss(5.7f,5.85f,a),ss(8.7f,8.85f,b))*(1-ss(.5f,2.5f,fp));m.a=mul(v(.88f,.88f,.87f),(.95f+.05f*hf((int)floorf(s/12),(int)floorf(p.x/18)))*(1-.28f*j));}
  if(m.n.z*0+dot(m.n,v(0,YB-p.y,RR-p.z))<0)m.e=had(m.a,h->k==9?v(.30f,.33f,.37f):v(.20f,.22f,.25f));return m;}  // light off the park below
 if(h->k==7){float a=alt(p);m.n=v(p.x>0?-1:1,0,0);float s=arcs(p);float q=(fr(s/120+.5f)-.5f)*120;if(fabsf(q)<3.4f)m.n=nrm(v(m.n.x*.8f,q/3.4f*.7f,0));m.a=mul(v(.84f,.85f,.86f),.93f+.07f*ss(.02f,.05f,fr(a/20)));return m;}
 int i=h->id;float*q=TN+i*9;float a=1-h->u-h->w;V n=nrm(v(q[0]*a+q[3]*h->u+q[6]*h->w,q[1]*a+q[4]*h->u+q[7]*h->w,q[2]*a+q[5]*h->u+q[8]*h->w));V gn=nrm(cross(TR[i].e1,TR[i].e2));if(dot(gn,d)>0)gn=mul(gn,-1);if(dot(n,gn)<0&&TM[i]!=3)n=mul(n,-1);float*c=TC+i*3;int k=TM[i];m.n=n;V al=v(c[0],c[1],c[2]);m.a=al;
 if(k==1){V em;m.a=had(panel(p,n,alt(p),fp,&em),al);}
 else if(k==3){m.tr=.6f;}
 else if(k==4){m.a=mul(al,.7f+.6f*vn(p.x*3+p.y*2,p.z*1.2f));}
 else if(k==7)return ground(p,n,fp/fmaxf(.25f,fabsf(dot(n,d))),0);
 else if(k==8){float u=(fabsf(n.x)>fabsf(n.y)?p.y:p.x),w=alt(p);if(fabsf(n.z)<.5f){float f=fr(w/4.f),g=fabsf(fr(u/2.6f)-.5f)*2.6f;float wn=ss(.16f,.18f,f)*ss(.86f,.84f,f)*ss(1.22f,1.18f,g);float l=hf((int)floorf(u/2.6f),(int)floorf(w/4.f)*3+1);m.a=mix(al,v(.09f,.13f,.17f),wn);m.e=mul(v(1.2f,.82f,.45f),wn*(l>.70f)*.6f);}}
 else if(k==10){m.e=mul(al,.9f);} else if(k==13)m.a=al; else if(k==11)m.a=v(.72f,.72f,.70f); else if(k==12)m.a=v(.07f,.14f,.035f);
 return m;}
I float lit(V p,V n,float r1,float r2){V s=SUN;V a=nrm(cross(s,v(0,0,1))),b=cross(s,a);float q=.0065f*sqrtf(r1),w=6.2832f*r2;s=nrm(add(s,add(mul(a,q*cosf(w)),mul(b,q*sinf(w)))));Hit h=trace(p,s,.02f,PLAN>.5f?500:1200,1,0,0);if(h.k)return 0;if(PLAN>.5f)return 1;if(ROOF){V n_;int w_;if(roof(p,s,1,2500,&n_,&w_,0,0)>0)return w_==2?.13f:.14f;}float t=(450-p.x)/s.x;V e=add(p,mul(s,t));float al=alt(e);if(al>320||al<0)return 1;float aa=fabsf(fr(arcs(e)/120+.5f)-.5f)*120;return 1-.86f*ss(5.4f,2.2f,aa);}
I V amb(V n){return mix(v(.34f,.38f,.32f),v(.60f,.76f,1.02f),.5f+.5f*n.z);}
static V hemi(V n,float a,float b){float r=sqrtf(a),t=6.2832f*b;V u=nrm(cross(fabsf(n.z)<.9f?v(0,0,1):v(1,0,0),n)),w=cross(n,u);return nrm(add(add(mul(u,r*cosf(t)),mul(w,r*sinf(t))),mul(n,sqrtf(1-a))));}
#define RN (*sd=hs(*sd+0x9e3779b9u),(*sd)*(1.f/4294967296.f))
I V beyond(V o,V d,float pa){V c=space(d,pa);float a0=alt(o);float L=d.z>1e-4f?fminf((560-a0)/fmaxf(d.z,.02f),14000):1200;if(fabsf(d.x)>1e-5f){float t=((d.x>0?450:-450)-o.x)/d.x;V p=add(o,mul(d,t));float a=alt(p);if(a<330)L=fminf(L,t);}L=fmaxf(L,0);float f=a0>520?0:1-expf(-L/5200.f);V g=mix(v(.10f,.22f,.52f),v(.40f,.62f,1.02f),expf(-fmaxf(d.z,0)*4.5f));return add(mul(c,1-f*.75f),mul(g,f));}
static V flat(V o,V d,Hit*g,float pa,uint32_t*sd,float am){ // colour of a second-hand hit: sun and a flat sky
 if(!g->k||g->k==6)return beyond(o,d,pa);Mt m=surf(o,d,g,pa);V q=add(add(o,mul(d,g->t)),mul(m.n,.06f+g->t*3e-4f));if(m.g==1)return mul(space(d,pa),.9f);if(m.g==2)return v(.16f,.27f,.38f);float bl=dot(m.n,SUN);V L=mul(amb(m.n),am);if(bl>0)L=add(L,mul(SUNC,bl*(g->k==5?1:lit(q,m.n,RN,RN))));L=add(had(m.a,L),m.e);return air(L,d,g->t,alt(o),alt(q));}
static V shade0(V o,V d,float pa,uint32_t*sd,float*depth){V th=v(1,1,1),ad=v(0,0,0);float t0=.05f;Hit h;*depth=1e6f;
 for(int st=0;st<7;st++){h=trace(o,d,t0,1e6f,0,1,1);if(h.k==3&&(TM[h.id]==5||TM[h.id]==6)){V p=add(o,mul(d,h.t));V gn=nrm(cross(TR[h.id].e1,TR[h.id].e2));if(TM[h.id]==5){float c=fabsf(dot(gn,d));float f=.13f+.87f*powf(1-c,4);V r=sub(d,mul(gn,2*dot(d,gn)));V rc=add(v(.10f,.15f,.22f),mul(v(.5f,.6f,.7f),fmaxf(0,r.z)*.5f));rc=add(rc,mul(SUNC,1.2f*powf(fmaxf(0,dot(r,SUN)),300)));ad=add(ad,had(th,mul(rc,f*1.2f)));th=had(th,mul(v(.80f,.90f,.93f),1-f));}
   else{float u=fabsf(gn.x)>fabsf(gn.y)?p.y:p.x;float z=p.z;float a=ss(.30f,.72f,fb(u*1.3f+3,z*.045f)*.6f+fb(u*4.1f,z*.09f)*.45f);a=.50f+.5f*a;if(RN<a){V L=add(mul(SUNC,.22f*(.4f+.6f*lit(add(p,mul(SUN,.3f)),SUN,.5f,.5f))),v(.40f,.52f,.66f));*depth=h.t;return add(ad,had(th,air(mul(L,.95f),d,h.t,alt(o),alt(p))));}}
   t0=h.t+.03f;continue;}break;}
 if(!h.k||h.k==6){V c=beyond(o,d,pa);if(h.k==6){V p=add(o,mul(d,h.t));float fr_=.03f+.5f*powf(1-fabsf(d.x),5);c=add(mul(c,.94f),mul(v(.16f,.24f,.36f),fr_));*depth=h.t;}return add(ad,had(th,c));}
 *depth=h.t;V p=add(o,mul(d,h.t));Mt m=surf(o,d,&h,pa);float a0=alt(o),a1=alt(p);V q=add(p,mul(m.n,.04f+h.t*.0004f));if(h.k==1)q.z=fmaxf(q.z,hz(&N,q.x,q.y)+.02f);V c=v(0,0,0);
 if(m.g==1){  // the hull: glass over stars, in a white frame
  float fp=pa*h.t/fmaxf(.2f,fabsf(d.z));V n=v(0,0,1);float cs=fabsf(d.z);float f=.035f+.965f*powf(1-cs,5);V r=v(d.x,d.y,fabsf(d.z));Hit g=trace(add(p,v(0,0,.05f)),r,.05f,1e6f,0,1,0);V rc=flat(add(p,v(0,0,.05f)),r,&g,pa*2,sd,.8f);
  float A=p.x*.8f+p.y*.6f,B=p.x*.8f-p.y*.6f;float a=fabsf(fr(A/26)-.5f)*26,b=fabsf(fr(B/26)-.5f)*26;float w=.26f+fp*.3f,k1=ss(13-w-fp,13-w+fp,fmaxf(a,b))*fminf(1,.52f/(.26f+fp*.6f));
  V fm=had(v(.80f,.82f,.84f),add(mul(SUNC,fmaxf(0,SUN.z)*lit(add(p,v(0,0,.1f)),n,RN,RN)),mul(amb(n),.55f)));V tr=PLAN>.5f?add(v(.014f,.022f,.055f),mul(stars(nrm(v(p.x*.004f+.01f*RN*0,p.y*.004f,-1)),.0016f),1.3f)):mul(space(d,pa),1.7f);c=mix(add(mul(tr,1-f),mul(rc,f)),fm,k1);if(PLAN>.5f)c=mix(tr,fm,k1*.8f);return add(ad,had(th,air(c,d,h.t,a0,a1)));}
 if(m.g==2){float k=.05f*ss(.8f,.05f,pa*h.t)+.012f;V n=nrm(v((fb(p.x*.35f,p.y*.35f)-fb(p.x*.35f+.3f,p.y*.35f))*k*20,(fb(p.x*.35f,p.y*.35f)-fb(p.x*.35f,p.y*.35f+.3f))*k*20,1));V r=sub(d,mul(n,2*dot(d,n)));if(r.z<.01f)r.z=.01f;r=nrm(r);V s=add(p,v(0,0,.08f));Hit g=trace(s,r,.05f,1e6f,0,1,0);V rc=flat(s,r,&g,pa*2,sd,.8f);float f=.025f+.975f*powf(1-cl(-dot(d,n),0,1),5);V body=v(.045f,.17f,.21f);body=mul(body,.8f+.7f*lit(s,n,RN,RN));c=mix(body,rc,f);if(PLAN>.5f)c=v(.10f,.27f,.36f);return add(ad,had(th,air(c,d,h.t,a0,a1)));}
 float nl=dot(m.n,SUN);float s=h.k==5?1:lit(q,m.n,RN,RN);if(m.tr>0){c=mul(SUNC,s*fabsf(nl)*(nl>0?1:m.tr));}else if(nl>0)c=mul(SUNC,s*nl);
 if(h.k==5||h.k>=7)c=add(c,mul(amb(m.n),.75f));else{V r=hemi(m.n,RN,RN);Hit g=trace(q,r,.05f,420,0,0,0);V L;if(!g.k){r.z=fabsf(r.z);L=mul(amb(r),.95f);}else{Mt b=surf(q,r,&g,pa*8+.02f);if(b.g)L=v(.10f,.14f,.22f);else{V w=add(add(q,mul(r,g.t)),mul(b.n,.08f));float bl=dot(b.n,SUN);L=mul(amb(b.n),.42f);if(bl>0)L=add(L,mul(SUNC,bl*lit(w,b.n,RN,RN)));L=add(had(b.a,L),b.e);}}c=add(c,L);}
 c=add(had(c,m.a),m.e);if(PLAN<.5f)c=air(c,d,h.t,a0,a1);return add(ad,had(th,c));}
static V shade(V o,V d,float pa,uint32_t*sd,float*dp){V c=shade0(o,d,pa,sd,dp);if(!ROOF||PLAN>.5f)return c;V n,m=v(1,1,1),a=v(0,0,0);int w;roof(o,d,.05f,*dp*.9999f,&n,&w,&m,&a);return add(had(c,m),a);}
void render(const float*pos,const float*look,float fov,int W,int H,int spp,float*rgb,float*dep){V o=v(pos[0],pos[1],pos[2]),f=nrm(sub(v(look[0],look[1],look[2]),o)),r=nrm(cross(f,v(0,0,1))),u=cross(r,f);float k=tanf(fov*.5f*3.14159265f/180);float pa=2*k/H;
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){V s=v(0,0,0);float D=0;for(int n=0;n<spp;n++){uint32_t sd_=hs(hs(i+j*8191)+n*7919),*sd=&sd_;float a=RN,b=RN;float X=((i+a)-W*.5f)*2/H*k,Y=(H*.5f-(j+b))*2/H*k;V d=nrm(add(f,add(mul(r,X),mul(u,Y))));float t;V c=shade(o,d,pa,sd,&t);c.x=fminf(c.x,6);c.y=fminf(c.y,6);c.z=fminf(c.z,6);s=add(s,c);if(!n||t<D)D=t;}
  float*q=rgb+((long)j*W+i)*3;q[0]=s.x/spp;q[1]=s.y/spp;q[2]=s.z/spp;dep[(long)j*W+i]=D;}}
// straight down (or tilted by the caller's axes): plan pictures. up = direction of the top of the page
void plan(float cx,float cy,float ux,float uy,float wm,int W,int H,int spp,float*rgb){float px=wm/W;V rt=v(uy,-ux,0);
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){V s=v(0,0,0);for(int n=0;n<spp;n++){uint32_t sd_=hs(hs(i+j*8191)+n*7919),*sd=&sd_;float a=RN,b=RN;float X=(i+a-W*.5f)*px,Y=(H*.5f-(j+b))*px;V o=v(cx+rt.x*X+ux*Y,cy+rt.y*X+uy*Y,900);float t;s=add(s,shade(o,v(.0001f,.0001f,-1),px/900,sd,&t));}float*q=rgb+((long)j*W+i)*3;q[0]=s.x/spp;q[1]=s.y/spp;q[2]=s.z/spp;}}
float zg(float x,float y){return hz(&N,x,y);}
float vis(const float*a,const float*b){V o=v(a[0],a[1],a[2]),d=sub(v(b[0],b[1],b[2]),o);float L=sqrtf(dot(d,d));d=mul(d,1/L);Hit h=trace(o,d,.5f,L-1.f,0,0,0);return h.k?h.t:-1;}

// ---- light for the game: what falls on a spot from everywhere but the sun
void irr(const float*P,const float*Nn,int n,int spp,float*out){
 #pragma omp parallel for schedule(dynamic,64)
 for(int i=0;i<n;i++){V p=v(P[i*3],P[i*3+1],P[i*3+2]),m=v(Nn[i*3],Nn[i*3+1],Nn[i*3+2]),c=v(0,0,0);uint32_t sd_=hs(i*7919+13),*sd=&sd_;V q=add(p,mul(m,.12f));
  for(int k=0;k<spp;k++){V r=hemi(m,(k+RN)/spp,RN);Hit g=trace(q,r,.05f,420,0,0,0);V L;if(!g.k){r.z=fabsf(r.z);L=mul(amb(r),.95f);}else{Mt b=surf(q,r,&g,.05f);if(b.g)L=v(.10f,.14f,.22f);else{V w=add(add(q,mul(r,g.t)),mul(b.n,.08f));float bl=dot(b.n,SUN);L=mul(amb(b.n),.42f);if(bl>0)L=add(L,mul(SUNC,bl*lit(w,b.n,RN,RN)));L=add(had(b.a,L),b.e);}}c=add(c,L);}
  out[i*3]=c.x/spp;out[i*3+1]=c.y/spp;out[i*3+2]=c.z/spp;}}
void grid_top(float x0,float y0,float r,int w,int h,float*out){
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){int id;float u,t;V o=v(x0+i*r+.01f,y0+j*r+.01f,300);float b=trt(o,v(.0001f,.0001f,-1),.05f,340,&id,&u,&t,0,0);out[j*w+i]=id>=0?300-b:-99;}}
void grid_under(float x0,float y0,float r,int w,int h,const float*ground,float*out){
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){int id;float u,t;V o=v(x0+i*r+.01f,y0+j*r+.01f,ground[j*w+i]+.4f);float b=trt(o,v(.0001f,.0001f,1),.05f,400,&id,&u,&t,0,0);out[j*w+i]=id>=0?o.z+b:400;}}
// how much of the sun each spot sees, the roof's and the wall's ribs left out (the page adds those)
void sunv(const float*P,const float*Nn,int n,float*out){
 #pragma omp parallel for schedule(dynamic,64)
 for(int i=0;i<n;i++){V p=v(P[i*3],P[i*3+1],P[i*3+2]),m=v(Nn[i*3],Nn[i*3+1],Nn[i*3+2]);float s=0;V a=nrm(v(-SUN.y,SUN.x,0)),b=cross(SUN,a);static const float J[5][2]={{0,0},{1,0},{-1,0},{0,1},{0,-1}};
  for(int k=0;k<5;k++){V d=nrm(add(SUN,add(mul(a,J[k][0]*.012f),mul(b,J[k][1]*.012f))));Hit h=trace(add(p,mul(m,.12f)),d,.05f,1500,0,0,0);s+=h.k?0:1;}out[i]=s/5;}}
// pictures for the page: the sky without its stars (all round, z up), Earth's disc, and a stretch of the ring's floor
void sky_tex(int W,int H,float*o){
 #pragma omp parallel for
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){float a=(i+.5f)/W*6.2831853f,e=((j+.5f)/H-.5f)*3.14159265f;V d=v(cosf(e)*cosf(a),cosf(e)*sinf(a),sinf(e));V b=nrm(v(.35f,.55f,.76f));float q=dot(d,b);float n=fb(d.x*5+d.z*3+20,d.y*5+d.z*2+20),n2=fb(d.x*13+40,(d.y+d.z)*13+40);float band=expf(-q*q*11)*(.35f+1.0f*n)*ss(.30f,.62f,n2+.25f*n);V c=add(v(.006f,.010f,.024f),add(mul(mix(v(.10f,.16f,.36f),v(.36f,.22f,.34f),ss(.4f,.7f,n)),band*.62f),mul(v(.012f,.022f,.055f),n)));float*p=o+(j*W+i)*3;p[0]=c.x;p[1]=c.y;p[2]=c.z;}}
void earth_tex(int W,float*o){V e=nrm(ED),a=nrm(cross(e,v(.3f,.1f,1))),bb=cross(a,e);
 #pragma omp parallel for
 for(int j=0;j<W;j++)for(int i=0;i<W;i++){V c=v(0,0,0);for(int k=0;k<9;k++){float x=((i+(k%3+.5f)/3)/W*2-1),y=((j+(k/3+.5f)/3)/W*2-1),r=sqrtf(x*x+y*y);if(r>.999f){x*=.999f/r;y*=.999f/r;}V d=add(mul(e,1),add(mul(a,x*ER),mul(bb,y*ER)));float r2=(x*x+y*y)*ER*ER;d=add(mul(e,sqrtf(1-r2)),add(mul(a,x*ER),mul(bb,y*ER)));V s=space(d,1e-6f);c=add(c,s);}float*p=o+(j*W+i)*3;p[0]=c.x/9;p[1]=c.y/9;p[2]=c.z/9;}}
void earth_axes(float*o){V e=nrm(ED),a=nrm(cross(e,v(.3f,.1f,1))),b=cross(a,e);float q[10]={e.x,e.y,e.z,a.x,a.y,a.z,b.x,b.y,b.z,ER};memcpy(o,q,40);}
void floor_tex(float s0,float r,int W,int H,int np,float*o){NP=np;YB=0;
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){V c=v(0,0,0);for(int k=0;k<4;k++){float x=-450+(i+.25f+.5f*(k&1))*900.f/W,s=s0+(j+.25f+.5f*(k>>1))*r,a=s/RR;V p=v(x,RR*sinf(a),RR-RR*cosf(a));Mt m=ringfloor(p,r);V n=v(m.n.x,m.n.y*cosf(a)+m.n.z*sinf(a),-m.n.y*sinf(a)+m.n.z*cosf(a));float nl=fmaxf(0,dot(n,SUN));c=add(c,had(m.a,add(mul(SUNC,nl),mul(amb(n),.75f))));}float*p=o+(j*W+i)*3;p[0]=c.x/4;p[1]=c.y/4;p[2]=c.z/4;}NP=0;}
