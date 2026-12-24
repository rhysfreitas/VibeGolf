// The Sky Islands' sea of cloud and towers, marched round the rock (its depth in), one picture and its depth from an eye.
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>
typedef struct{float x,y,z;}V;static V v(float a,float b,float c){V r={a,b,c};return r;}static V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}static V mul(V a,float k){return v(a.x*k,a.y*k,a.z*k);}static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static V nrm(V a){return mul(a,1/sqrtf(dot(a,a)));}
static float cl(float a,float l,float h){return a<l?l:a>h?h:a;}static float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}static float mix(float a,float b,float t){return a+(b-a)*t;}
#define NN 128
static float *wo,*pe;static unsigned hs(int i,int j,int k){unsigned h=i*374761393u+j*668265263u+k*2147483647u*3u;h=(h^(h>>13))*1274126177u;h^=h>>16;h*=2654435761u;return h^(h>>15);}
static float worley(float x,float y,float z,int P){int X=floorf(x),Y=floorf(y),Z=floorf(z);float m=9;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)for(int k=-1;k<2;k++){int a=X+i,b=Y+j,c=Z+k;unsigned h=hs((a%P+P)%P,(b%P+P)%P,(c%P+P)%P);float dx=a+(h&1023)/1024.f-x,dy=b+((h>>10)&1023)/1024.f-y,dz=c+((h>>20)&1023)/1024.f-z;float d=dx*dx+dy*dy+dz*dz;if(d<m)m=d;}return sqrtf(m);}
static float vnz(float x,float y,float z,int P){int X=floorf(x),Y=floorf(y),Z=floorf(z);float u=x-X,w=y-Y,t=z-Z;u=u*u*(3-2*u);w=w*w*(3-2*w);t=t*t*(3-2*t);float r=0;for(int i=0;i<2;i++)for(int j=0;j<2;j++)for(int k=0;k<2;k++)r+=(hs(((X+i)%P+P)%P+77,((Y+j)%P+P)%P,((Z+k)%P+P)%P)&65535)/65535.f*(i?u:1-u)*(j?w:1-w)*(k?t:1-t);return r;}
static float tx(const float*T,float x,float y,float z){x*=NN;y*=NN;z*=NN;float fx=floorf(x),fy=floorf(y),fz=floorf(z);int i=(int)fx&127,j=(int)fy&127,k=(int)fz&127,i1=(i+1)&127,j1=(j+1)&127,k1=(k+1)&127;x-=fx;y-=fy;z-=fz;
#define A(a,b,c) T[((a)<<14)|((b)<<7)|(c)]
return mix(mix(mix(A(i,j,k),A(i1,j,k),x),mix(A(i,j1,k),A(i1,j1,k),x),y),mix(mix(A(i,j,k1),A(i1,j,k1),x),mix(A(i,j1,k1),A(i1,j1,k1),x),y),z);}
typedef struct{V c;float r,sy;}S;static S sp[4000];static int ns=0;static void ball(float x,float y,float f,float r,float sy){sp[ns++]=(S){v(x,y,f),r,sy};}
static unsigned sd=11;static float R(){sd=sd*1664525u+1013904223u;return (sd>>8)/16777216.f;}
// a tower: a stack of shouldering domes from the sea to its crown, leaning a little downwind
static void tower(float x,float f,float r,float top,float lean){float y=-95;int n=0;while(y<top&&n<60){float t=(y+95)/(top+95),rr=r*(1.0f-.52f*powf(t,1.6f))*(.8f+.4f*R());float a=6.28f*R(),o=r*.42f*(1-.5f*t);ball(x+cosf(a)*o+lean*t*r,y,f+sinf(a)*o,rr,.92f);ball(x-cosf(a)*o*.8f+lean*t*r,y+rr*.3f,f-sinf(a)*o*.8f,rr*.8f,.95f);y+=rr*.62f;n++;}}
// spatial grid for balls
#define GX 60
#define GZ 130
#define CS 40.f
static short *gl[GX][GZ];static int gn[GX][GZ];
static void build(){for(int i=0;i<GX;i++)for(int j=0;j<GZ;j++){short t[4000];int n=0;float x0=(i-GX/2)*CS,z0=j*CS-300;for(int k=0;k<ns;k++){float m=sp[k].r+60;if(sp[k].c.x>x0-m&&sp[k].c.x<x0+CS+m&&sp[k].c.z>z0-m&&sp[k].c.z<z0+CS+m)t[n++]=k;}gl[i][j]=malloc(2*n+2);memcpy(gl[i][j],t,2*n);gn[i][j]=n;}}
static float floorY(float x,float f){float n=tx(pe,x/700,.3f,f/700)*.6f+tx(pe,x/260+.4f,.6f,f/260)*.4f;float l=-104+44*(n-.5f)*2;return l;}
static float base(V p){ // smooth signed distance (negative inside), metres
  float d=(p.y-floorY(p.x,p.z))*.8f;int i=(int)floorf(p.x/CS)+GX/2,j=(int)floorf((p.z+300)/CS);
  if(i>=0&&i<GX&&j>=0&&j<GZ){short*g=gl[i][j];int n=gn[i][j];const float K=9;for(int q=0;q<n;q++){S*s=&sp[g[q]];float dx=p.x-s->c.x,dy=(p.y-s->c.y)/s->sy,dz=p.z-s->c.z;float r2=dx*dx+dy*dy+dz*dz,lim=s->r+d+K;if(lim<0||r2>lim*lim)continue;float e=(sqrtf(r2)-s->r)*(s->sy<.8f?s->sy*1.1f:1);float h=cl(.5f+.5f*(d-e)/K,0,1);d=mix(d,e,h)-K*h*(1-h);}}
  return d;}
static float detail(V p,int o){ // cauliflower: billows on billows, big to small
  float wx=(tx(pe,p.x/90,p.y/90,p.z/90)-.5f)*14,wy=(tx(pe,p.x/90+.5f,p.y/90,p.z/90+.3f)-.5f)*14;p.x+=wx;p.z+=wy;
  float s=tx(wo,p.x/420,p.y/420,p.z/420)*27.f;if(o>1)s+=tx(wo,p.z/190+.3f,p.x/190,p.y/190+.7f)*16.f;else s+=8.f;if(o>2)s+=tx(wo,p.y/84,p.z/84+.2f,p.x/84)*8.6f;else s+=4.3f;if(o>3)s+=tx(wo,p.x/36+.1f,p.y/36,p.z/36)*3.9f;else s+=1.95f;if(o>4)s+=tx(wo,p.z/15,p.y/15,p.x/15)*1.5f;else s+=.75f;return s-20.f;}
static __thread float wd=2;static float dens(V p,int o){float b=base(p);if(b>21)return 0;if(b<-34)return 1;float d=b+detail(p,o);return cl(-d/wd,0,1);}
static V sun;static float SIG=.14f;
static V sky(V d){float e=cl(d.y,-.05f,1);V z=v(.022f,.115f,.46f),h=v(.40f,.58f,.80f);float t=powf(cl(e*1.5f,0,1),.55f);V c=v(mix(h.x,z.x,t),mix(h.y,z.y,t),mix(h.z,z.z,t));
  // high thin cirrus combed by the wind
  if(d.y>.02f){float u=d.x/(d.y+.12f),w=d.z/(d.y+.12f);float n=tx(pe,u*.10f+.02f*w,.2f,w*.028f)*.55f+tx(pe,u*.31f,.7f,w*.07f)*.3f+tx(pe,u*.9f,.1f,w*.19f)*.15f;float k=ss(.50f,.80f,n)*.42f*ss(.02f,.14f,d.y);c=v(mix(c.x,.93f,k),mix(c.y,.95f,k),mix(c.z,.98f,k));}
  float m=cl(dot(d,sun),0,1);c=add(c,mul(v(1,.72f,.38f),.22f*powf(m,3)));return c;}
static float hg(float c,float g){return (1-g*g)/(12.566f*powf(1+g*g-2*g*c,1.5f));}
static int W,H;static float *im,*dp,*zb=0,*al;static V eye,fw,up,rt;static float tv,sft=0;static int nexty=0;static pthread_mutex_t mu=PTHREAD_MUTEX_INITIALIZER;
static void px(int X,int Y,float*o,float*od){unsigned h=hs(X,Y,5);float j=(h&65535)/65536.f;V d=nrm(add(fw,add(mul(rt,((X+.5f)/W*2-1)*tv*W/H),mul(up,(1-(Y+.5f)/H*2)*tv+sft))));
  V L=v(0,0,0);float T=1,t=2+3*j,dd=15000;V hz=v(.56f,.67f,.82f);float c=dot(d,sun);
  float tm=zb?zb[Y*W+X]/dot(d,fw):1e9f;int hit=0;for(int s=0;s<1500&&t<7600&&T>.012f;s++){if(t>=tm){hit=1;break;}V p=add(eye,mul(d,t));if(p.y>620&&d.y>0)break;float b=base(p);if(b>22){float q=(b-20)*.8f+.5f;t+=q>38?38:q;continue;}
    float st=cl(t*.0038f,.9f,4);wd=t<500?2:2+(t-500)*.006f;if(wd>12)wd=12;int o=t<260?5:t<700?4:t<1700?3:2;float r=dens(p,o);if(r<=.004f){t+=st*.9f;continue;}
    float ext=r*SIG;if(t>600)ext*=1; // sun through the cloud: a march with growing steps
    float tau=0,ls=3.5f,lt=ls*(.55f+.3f*j);for(int q=0;q<9;q++){V l=add(p,mul(sun,lt));tau+=dens(l,q<3?(o<4?o:4):q<5?2:1)*ls*SIG;ls*=1.62f;lt+=ls*.8f;if(tau>14)break;}
    float at=0,us=7,ut=5;for(int q=0;q<4;q++){at+=dens(add(p,v(sinf(q*2.4f)*.5f*ut,ut,cosf(q*2.4f)*.5f*ut)),2)*us*SIG;us*=1.9f;ut+=us*.8f;}
    float S0=0,a=1,bb=1,g=1;for(int q=0;q<4;q++){S0+=a*expf(-bb*tau)*(.72f*hg(c,.62f*g)+.28f*hg(c,-.24f*g));a*=.50f;bb*=.36f;g*=.5f;}
    float pw=1-.55f*expf(-(tau*1.4f+.25f)); // darker thin edges facing the sun: the powdered look
    V sl=mul(v(1.0f,.80f,.57f),S0*11.5f*pw);float ao=.10f+.90f*expf(-at*.30f);float hgt=ss(-90,160,p.y);
    V am=add(mul(v(.24f,.42f,.80f),.95f*ao*(.45f+.55f*hgt)),mul(v(.50f,.50f,.55f),.22f*(1-.6f*hgt)*expf(-at*.05f)+.05f));
    V e=add(sl,am);float fg=1-expf(-powf(t/2900.f,1.25f));e=v(mix(e.x,hz.x,fg),mix(e.y,hz.y,fg),mix(e.z,hz.z,fg));
    float tr=expf(-ext*st);L=add(L,mul(e,T*(1-tr)));if(T>.5f&&T*tr<=.5f)dd=t;T*=tr;t+=st;}
  if(tm<1e8f)hit=1;if(!hit){V k=sky(d);L=add(L,mul(k,T));}else{float fg=1-expf(-powf(tm/5200.f,1.25f));L=add(L,mul(hz,T*fg));T*=1-fg;}al[Y*W+X]=hit?T:0;o[0]=L.x;o[1]=L.y;o[2]=L.z;*od=dd*dot(d,fw);}
static void*work(void*_){for(;;){pthread_mutex_lock(&mu);int y=nexty++;pthread_mutex_unlock(&mu);if(y>=H)return 0;for(int x=0;x<W;x++)px(x,y,im+3*(y*W+x),dp+y*W+x);}}
int main(int c,char**a){ // W H eye look(dir) vfov out
  W=atoi(a[1]);H=atoi(a[2]);eye=v(atof(a[3]),atof(a[4]),atof(a[5]));fw=nrm(v(atof(a[6]),atof(a[7]),atof(a[8])));tv=tanf(atof(a[9])*.5f*.0174533f);rt=nrm(v(fw.z,0,-fw.x));up=v(fw.y*rt.z*-1+0,0,0);up=nrm(v(-fw.y*fw.x,fw.x*fw.x+fw.z*fw.z,-fw.y*fw.z));
  wo=malloc(4*NN*NN*NN);pe=malloc(4*NN*NN*NN);for(int i=0;i<NN;i++)for(int j=0;j<NN;j++)for(int k=0;k<NN;k++){float x=i/(float)NN,y=j/(float)NN,z=k/(float)NN;wo[(i<<14)|(j<<7)|k]=cl(worley(x*8,y*8,z*8,8)*1.05f,0,1);pe[(i<<14)|(j<<7)|k]=vnz(x*4,y*4,z*4,4)*.5f+vnz(x*8,y*8,z*8,8)*.28f+vnz(x*16,y*16,z*16,16)*.15f+vnz(x*32,y*32,z*32,32)*.07f;}
  sun=nrm(v(-.80f,.46f,-.20f)); // over the left shoulder: the right wall lit, the left wall shaded
#include "towers.h"
  if(c>11)sft=atof(a[11]);build();im=malloc(12*W*H);dp=malloc(4*W*H);al=calloc(W*H,4);if(c>12){FILE*g=fopen(a[12],"rb");zb=malloc(4*W*H);if(fread(zb,4,W*H,g)<1)return 1;fclose(g);}pthread_t t[2];for(int i=0;i<2;i++)pthread_create(t+i,0,work,0);for(int i=0;i<2;i++)pthread_join(t[i],0);
  FILE*f=fopen(a[10],"wb");fwrite(im,12,W*H,f);fwrite(dp,4,W*H,f);fwrite(al,4,W*H,f);fclose(f);return 0;}
