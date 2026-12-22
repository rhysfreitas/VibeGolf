// g++ -O3 -march=native -ffast-math -fopenmp -shared -fPIC
#include <cmath>
#include <vector>
#include <algorithm>
#include <cstdint>
#include <cstring>
using namespace std; typedef float f;
struct V{f x,y,z;}; static inline V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};} static inline V operator*(V a,f s){return{a.x*s,a.y*s,a.z*s};} static inline f dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline V nrm(V a){f l=1/sqrtf(dot(a,a)+1e-20f);return a*l;}
static f NT[1<<16];static bool ni=false;static void ninit(){if(ni)return;uint32_t s=12345;for(int i=0;i<65536;i++){s=s*1664525u+1013904223u;NT[i]=(s>>8)/16777216.f;}ni=true;}
static inline f hh(int x,int y,int z){return NT[(uint32_t)(x*73856093u^y*19349663u^z*83492791u)*2654435769u>>16];}
static inline f vn(f x,f y,f z){int a=floorf(x),b=floorf(y),c=floorf(z);x-=a;y-=b;z-=c;x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z);
 #define L(p,q,t) ((p)+((q)-(p))*(t))
 return L(L(L(hh(a,b,c),hh(a+1,b,c),x),L(hh(a,b+1,c),hh(a+1,b+1,c),x),y),L(L(hh(a,b,c+1),hh(a+1,b,c+1),x),L(hh(a,b+1,c+1),hh(a+1,b+1,c+1),x),y),z);}
static inline f fb(f x,f y,f z,int o){f s=0,a=.5,t=0;for(int i=0;i<o;i++){s+=a*vn(x,y,z);t+=a;a*=.5;x=x*2+17.3f;y=y*2+9.1f;z=z*2+4.7f;}return s/t;}
static inline f ss(f a,f b,f x){f t=min(1.f,max(0.f,(x-a)/(b-a)));return t*t*(3-2*t);}
static inline f smaxf(f a,f b,f k){f h=min(1.f,max(0.f,.5f+.5f*(a-b)/k));return b*(1-h)+a*h+k*h*(1-h);}
extern "C" {
// maps are 1 m grids w*h; rooms: rows of [x,y,w,h,z] split by off[]
void field(f*out,int nx,int ny,int nz,f x0,f y0,f z0,f s,const f*FB,const f*FC,const f*FD,const f*FS,const f*DB,const f*DCh,const f*SW,const f*turf,int w,int h,f mx,f my,
  const f*rm,const int*off,const f*rp,int nr,const f*ex,int nex){ninit();
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<ny;j++)for(int i=0;i<nx;i++){f x=x0+i*s,y=y0+j*s;int a=min(w-1,max(0,(int)lroundf(x-mx))),b=min(h-1,max(0,(int)lroundf(y-my)));int k=b*w+a;
  vector<f> rq(nr),rh(nr),rz(nr),rw(nr);
  for(int r=0;r<nr;r++){f best=1e9;for(int q=off[r];q<off[r+1]-1;q++){const f*A=rm+q*5,*B=A+5;f dx=B[0]-A[0],dy=B[1]-A[1];f t=min(1.f,max(0.f,((x-A[0])*dx+(y-A[1])*dy)/(dx*dx+dy*dy)));f d=hypotf(x-A[0]-dx*t,y-A[1]-dy*t);f ww=A[2]+(B[2]-A[2])*t;if(d/ww<best){best=d/ww;rh[r]=A[3]+(B[3]-A[3])*t;rz[r]=A[4]+(B[4]-A[4])*t;rw[r]=ww;}}rq[r]=best;}
  for(int c=0;c<nz;c++){f z=z0+c*s,cv=-1e9;
   for(int r=0;r<nr;r++){f v=max(0.f,(z-rz[r])/rh[r]);if(rq[r]>1.6f||v>1.6f)continue;f p=rp[r];f e=powf(powf(rq[r],p)+powf(v,p),1/p);f d=(1-e)*min(rw[r],rh[r]);cv=cv<-1e8?d:smaxf(cv,d,9);}
   for(int q=0;q<nex;q++){const f*E=ex+q*10;f d=-1e9;int T=(int)E[0];
    if(T==0){f u=(x-E[1])/E[4],v=(y-E[2])/E[5],t=max(0.f,(z-E[3])/E[6]);f p=E[7];f e=powf(powf(hypotf(u,v),p)+powf(t,p),1/p);d=(1-e)*min(min(E[4],E[5]),E[6]);}        // hall: ellipse, dome
    else if(T==1){d=E[4]-sqrtf((x-E[1])*(x-E[1])+(y-E[2])*(y-E[2])+(z-E[3])*(z-E[3]));}                                                                              // sphere
    else if(T==2){if(z>E[3]){f g=E[6]*max(0.f,z-E[3]);f ox=x-E[1]-E[7]*(z-E[3]),oy=y-E[2]-E[8]*(z-E[3]);d=min(E[4]+g-hypotf(ox,oy)+5*(fb(x/24,y/24,2.2f,2)-.5f)*2,(z-E[3])+0.f);}}  // shaft to the sky, flaring, leaning
    else if(T==3){if(z>E[3]){f dx=E[4]-E[1],dy=E[5]-E[2];f t=min(1.f,max(0.f,((x-E[1])*dx+(y-E[2])*dy)/(dx*dx+dy*dy)));d=min(E[6]*(.75f+.5f*vn(t*7,1,1))-hypotf(x-E[1]-dx*t,y-E[2]-dy*t),z-E[3]);}}  // a slot
    if(d>-60)cv=cv<-1e8?d:smaxf(cv,d,7);}
   if(cv<-40){cv=-40;}else{ // bays, beds and blocks
    f B=floorf((z+2.2f*fb(x/50,y/50,1,2))/5.2f);f bed=NT[((int)B*37)&65535];f big=(fb(x/38,y/38,z/30,3)-.5f)*2;f mid=1-2*fabsf(fb(x/15+7,y/15,z/19,2)-.5f)*2;f sm=(fb(x/6,y/6,z/4.5f,2)-.5f)*2;
    cv+=9*big+4.0f*(mid-.5f)+2.6f*(bed-.5f)+1.5f*sm;}
   f sk=z-FS[k];f up=smaxf(cv,sk,2.5f);if(cv<-30&&sk<0)up=max(cv,sk);
   // the lower ground, level by level
   f gb=max(z-FB[k],DB[k]);if(SW[k]>0)gb=max(gb,min(SW[k],z-20));gb=max(gb,SW[k]>-6?min(SW[k],z-20):-1e9f);
   f gc=max(z-FC[k],x<1215?-DCh[k]:-1e9f);f g=min(gb,min(gc,z-FD[k]));
   f v=min(up,g+.35f);
   out[((size_t)c*ny+j)*nx+i]=max(-30.f,min(30.f,v));}
 }}
// solids: cones [x,y,zbase,zt,r] flute seed ; subtract from air
void cones(f*A,int nx,int ny,int nz,f x0,f y0,f z0,f s,const f*C,int n){ninit();
 for(int q=0;q<n;q++){const f*E=C+q*6;f x1=E[0],y1=E[1],zb=E[2],zt=E[3],r=E[4],fl=E[5];f rr=r*1.35f+s*2;int i0=max(0,(int)((x1-rr-x0)/s)),i1=min(nx-1,(int)((x1+rr-x0)/s)+1),j0=max(0,(int)((y1-rr-y0)/s)),j1=min(ny-1,(int)((y1+rr-y0)/s)+1);f lo=min(zb,zt)-s*2,hi=max(zb,zt)+s*2;int k0=max(0,(int)((lo-z0)/s)),k1=min(nz-1,(int)((hi-z0)/s)+1);
  for(int k=k0;k<=k1;k++)for(int j=j0;j<=j1;j++)for(int i=i0;i<=i1;i++){f x=x0+i*s,y=y0+j*s,z=z0+k*s;f t=(z-zb)/(zt-zb);if(t<-.1f||t>1.05f)continue;t=min(1.f,max(0.f,t));f R;
    if(fl>1.5f)R=r*(.55f+.45f*powf(fabsf(2*t-1),2.2f));else R=r*(powf(1-t,.75f)*.8f+.28f*powf(1-t,5.f));
    f a=atan2f(y-y1,x-x1);R*=1+.22f*(vn(cosf(a)*2.2f+x1,sinf(a)*2.2f+y1,z/14)-.5f)*2+.34f*(vn(z/2.7f,x1,y1)-.5f)*2;f d=hypotf(x-x1,y-y1)-R;f&v=A[((size_t)k*ny+j)*nx+i];v=min(v,d);}}}
// a wall with an eye through it: a,b ends; half thickness; eye centre (x,y,z), half width, half height
void fin(f*A,int nx,int ny,int nz,f x0,f y0,f z0,f s,const f*E){f dx=E[2]-E[0],dy=E[3]-E[1],L=hypotf(dx,dy);dx/=L;dy/=L;
 for(int j=0;j<ny;j++)for(int i=0;i<nx;i++){f x=x0+i*s,y=y0+j*s;f u=(x-E[0])*dx+(y-E[1])*dy,v=-(x-E[0])*dy+(y-E[1])*dx;if(u<-30||u>L+30||fabsf(v)>40)continue;
  for(int k=0;k<nz;k++){f z=z0+k*s;f n=5*(fb(x/19,y/19,z/16,3)-.5f)*2;f t=max(max(-u,u-L),fabsf(v)-E[4]*(1+.35f*ss(26,4,z)))+n;f eu=(x-E[5])*dx+(y-E[6])*dy;f e=(1-hypotf(eu/E[8],(z-E[7])/E[9]))*min(E[8],E[9])+n*.7f;f d=max(t,e);f&q=A[((size_t)k*ny+j)*nx+i];q=min(q,d);}}}
// ---------- light ----------
struct W{const f*A;const f*E;int nx,ny,nz,ex,ey,ez;f x0,y0,z0,s,es;const f*G;const uint8_t*K;int w,h;f mx,my;const f*FS;V sun;const f*lamp;int nl;f ztop;};
static inline f at(const W&w,f x,f y,f z){x=(x-w.x0)/w.s;y=(y-w.y0)/w.s;z=(z-w.z0)/w.s;if(z>=w.nz-1)return 30;int i=x,j=y,k=z;if(x<0||y<0||z<0||i>=w.nx-1||j>=w.ny-1)return -9;x-=i;y-=j;z-=k;const f*p=w.A+((size_t)k*w.ny+j)*w.nx+i;size_t Y=w.nx,Z=(size_t)w.nx*w.ny;
 return L(L(L(p[0],p[1],x),L(p[Y],p[Y+1],x),y),L(L(p[Z],p[Z+1],x),L(p[Z+Y],p[Z+Y+1],x),y),z);}
static inline f ed(const W&w,V p){int i=(p.x-w.x0)/w.es+.5f,j=(p.y-w.y0)/w.es+.5f,k=(p.z-w.z0)/w.es+.5f;if(k>=w.ez)return (p.z-w.ztop)+8;if(i<0||j<0||k<0||i>=w.ex||j>=w.ey)return 0;return w.E[((size_t)k*w.ey+j)*w.ex+i];}
// 0 escaped to the sky, 1 hit (p updated), 2 lost
static int march(const W&w,V&p,V d,f mxd){f t=0;for(int i=0;i<160;i++){if(p.z>w.ztop&&d.z>=0)return 0;if(p.x<w.x0+4||p.y<w.y0+4||p.x>w.x0+w.nx*w.s-6||p.y>w.y0+w.ny*w.s-6)return d.z>-.02f&&p.z>60?0:2;f e=ed(w,p)-w.es*1.4f;f q=e>1.6f?e:1.3f;p=p+d*q;t+=q;if(t>mxd)return 2;if(e<=1.6f&&at(w,p.x,p.y,p.z)<0)return 1;}return 2;}
static inline uint32_t rs(uint32_t&s){s^=s<<13;s^=s>>17;s^=s<<5;return s;} static inline f rf(uint32_t&s){return (rs(s)>>8)/16777216.f;}
static V grad(const W&w,V p){f e=w.s*.8f;return nrm({at(w,p.x+e,p.y,p.z)-at(w,p.x-e,p.y,p.z),at(w,p.x,p.y+e,p.z)-at(w,p.x,p.y-e,p.z),at(w,p.x,p.y,p.z+e)-at(w,p.x,p.y,p.z-e)});}
static V cosd(V n,uint32_t&s){f a=6.2831853f*rf(s),z=2*rf(s)-1,r=sqrtf(max(0.f,1-z*z));return nrm({n.x+r*cosf(a),n.y+r*sinf(a),n.z+z+1e-4f});}
static const V SKY={.80f,1.0f,1.32f},SUNC={5.2f,4.7f,3.9f};
static V mul(V a,V b){return{a.x*b.x,a.y*b.y,a.z*b.z};}
static V albedo(const W&w,V p){int a=min(w.w-1,max(0,(int)lroundf(p.x-w.mx))),b=min(w.h-1,max(0,(int)lroundf(p.y-w.my)));int k=b*w.w+a;f g=w.G[k];uint8_t c=w.K[k];if(fabsf(p.z-g)<2.2f){if(c==1)return{.12f,.22f,.06f};if(c==2)return{.62f,.54f,.40f};if(c==3)return{.10f,.22f,.22f};}if(p.z>w.FS[k]-1.5f)return{.09f,.15f,.05f};return{.50f,.47f,.41f};}
static V direct(const W&w,V p,V n,uint32_t&s,bool sun){V r={0,0,0};f c=dot(n,w.sun);if(sun&&c>0){V q=p+n*2.f;V d=nrm({w.sun.x+.012f*(rf(s)-.5f),w.sun.y+.012f*(rf(s)-.5f),w.sun.z});if(march(w,q,d,900)==0)r=r+SUNC*c;}
 if(w.nl){int i=min(w.nl-1,(int)(rf(s)*w.nl));const f*Q=w.lamp+i*7;V l={Q[0]-p.x,Q[1]-p.y,Q[2]-p.z};f d2=dot(l,l);if(d2<140*140){f d=sqrtf(d2);l=l*(1/d);f cc=dot(l,n);if(cc>0){V q=p+n*1.6f;f k=w.nl*cc*Q[6]/(d2+9);if(march(w,q,l,max(.1f,d-4))==2)r=r+V{Q[3]*k,Q[4]*k,Q[5]*k};}}}
 return r;}
static V gather(const W&w,V p,V n,uint32_t&s,bool full){V d=full?cosd(n,s):cosd(n,s);V th={1,1,1},r={0,0,0};V q=p+n*2.f;for(int b=0;b<4;b++){int h=march(w,q,d,1500);if(h==0){f u=.55f+.75f*max(0.f,d.z);return r+mul(th,SKY*u);}if(h==2)return r;V m=grad(w,q);if(dot(m,d)>0)m=m*-1.f;V a=albedo(w,q);th=mul(th,a);q=q+m*.8f;r=r+mul(th,direct(w,q,m,s,true))*(1.f);d=cosd(m,s);q=q+m*1.2f;}return r;}
void bake(const f*A,const f*E,const int*di,const f*df,const f*G,const uint8_t*K,const f*FS,const f*lamp,int nl,const f*P,const f*N,int n,int spp,f*out){ninit();W w;w.A=A;w.E=E;w.nx=di[0];w.ny=di[1];w.nz=di[2];w.ex=di[3];w.ey=di[4];w.ez=di[5];w.w=di[6];w.h=di[7];w.x0=df[0];w.y0=df[1];w.z0=df[2];w.s=df[3];w.es=df[4];w.mx=df[5];w.my=df[6];w.sun={df[7],df[8],df[9]};w.ztop=df[10];w.G=G;w.K=K;w.FS=FS;w.lamp=lamp;w.nl=nl;
 #pragma omp parallel for schedule(dynamic,256)
 for(int i=0;i<n;i++){uint32_t s=i*2654435769u+77;rs(s);rs(s);V p={P[i*3],P[i*3+1],P[i*3+2]},m={N[i*3],N[i*3+1],N[i*3+2]},r={0,0,0};bool amb=dot(m,m)<.1f;for(int k=0;k<spp;k++){V nn=m;if(amb){f a=6.2831853f*rf(s),z=2*rf(s)-1,q=sqrtf(1-z*z);nn={q*cosf(a),q*sinf(a),z};}
   r=r+gather(w,p,nn,s,true);if(k<spp/2)r=r+direct(w,p+nn*.4f,nn,s,false)*2.f;}r=r*(1.f/spp);out[i*4]=r.x;out[i*4+1]=r.y;out[i*4+2]=r.z;int sv=0;for(int k=0;k<4;k++){V q=p+(amb?V{0,0,0}:m*2.f)+V{(rf(s)-.5f)*(amb?4:1),(rf(s)-.5f)*(amb?4:1),0};if(march(w,q,w.sun,900)==0)sv++;}out[i*4+3]=sv/4.f;}}
}
