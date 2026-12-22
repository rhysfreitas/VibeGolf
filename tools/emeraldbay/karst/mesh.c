// The rock as one 3D shape: overhangs, sea notches, shafts, caves and arches. Surface nets on a 1.6 m grid.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
static int NX,NY;static float X0,Y0;static float *m1,*T1,*m2,*T2,*hole,*bell,*waist,*G,*turf;static float tube[8][7];static int nt;
static float*rd(const char*n){char p[99];sprintf(p,"data/%s.f32",n);FILE*f=fopen(p,"rb");float*a=malloc(4L*NX*NY);if(fread(a,4,(long)NX*NY,f)==0)exit(1);fclose(f);return a;}
static inline float bl(const float*A,float x,float y){x-=X0;y-=Y0;if(x<0)x=0;if(y<0)y=0;if(x>NX-1.01f)x=NX-1.01f;if(y>NY-1.01f)y=NY-1.01f;int i=x,j=y;float u=x-i,v=y-j;const float*p=A+(long)j*NX+i;return(p[0]*(1-u)+p[1]*u)*(1-v)+(p[NX]*(1-u)+p[NX+1]*u)*v;}
static inline float hs(int x,int y,int z){unsigned h=x*374761393u+y*668265263u+z*2147483647u*3u+z*1274126177u;h=(h^(h>>13))*1274126177u;h^=h>>16;return(h&0xffff)/65535.f;}
static inline float vn(float x,float y,float z){int i=floorf(x),j=floorf(y),k=floorf(z);float u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
#define L(a,b,t) ((a)+((b)-(a))*(t))
 return L(L(L(hs(i,j,k),hs(i+1,j,k),u),L(hs(i,j+1,k),hs(i+1,j+1,k),u),v),L(L(hs(i,j,k+1),hs(i+1,j,k+1),u),L(hs(i,j+1,k+1),hs(i+1,j+1,k+1),u),v),w);}
typedef struct{float m1,T1,m2,T2,h,b,w,t;}Col;
static Col col(float x,float y){Col c={bl(m1,x,y),bl(T1,x,y),bl(m2,x,y),bl(T2,x,y),bl(hole,x,y),bl(bell,x,y),bl(waist,x,y),bl(turf,x,y)};return c;}
static inline float mx(float a,float b){return a>b?a:b;}static inline float mn(float a,float b){return a<b?a:b;}
static inline float cl(float a,float l,float h){return a<l?l:a>h?h:a;}
static float rock(const Col*c,float x,float y,float z){
 float b=mn(c->m1,c->m2);if(b>24)return b;
 float a=vn(x/19,y/19,z/40)-.5f,n6=vn(x/7.5f+9,y/7.5f,z/15)-.5f,n3=vn(x/3.7f,y/3.7f+5,z/5.5f)-.5f,f=1-fabsf(2*vn(x/6.2f+40,y/6.2f,z/70)-1);
 float w=11.f*a+5.6f*n6+2.0f*n3-3.4f*(f-.5f)+5.f*(vn(x/44,y/44,z/120)-.5f);
 float bed=2.0f*(vn(3.3f,7.1f,z/3.4f)-.5f)+3.4f*(vn(x/60,y/60,z/9)-.5f);
 float sea=(3.6f+c->w*.35f)*expf(-(z-1.6f)*(z-1.6f)/9.f)+c->w*expf(-(z-7)*(z-7)/52.f);   // the notch the sea is cutting now
 float old=2.6f*expf(-(z-16.5f)*(z-16.5f)/5.f)*cl(vn(x/50+3,y/50,0)*2.6f-.6f,0,1);           // and an older one
 float over=-2.4f*sinf(cl((z-18)/38,0,1)*3.14159f)*cl(vn(x/42+8,y/42,2)*3-1.f,0,1);           // bellies that lean out
 float s1=1;if(c->w>.5f)s1=.35f;
 float r1=mx(c->m1+(w*.52f+bed)*s1+sea+old*s1+over*s1*.6f,z-c->T1);
 float hh=c->T2>1?z/c->T2:9;float r2=mx(c->m2+w+bed*1.2f+sea+old+over,(z-c->T2+3.5f*n6*2)*.6f);
 float r=mn(r1,r2);
 if(c->h<30){float top=52;float o=c->h-c->b*(1-cl(z/top,0,1.2f))-.0f+(w*.62f+bed)*cl((c->h+9)/9,0,1)*cl((c->t+1)/8,.03f,1);r=mx(r,-o);}
 for(int i=0;i<nt;i++){float*t=tube[i];float dx=t[2]-t[0],dy=t[3]-t[1],Ln=sqrtf(dx*dx+dy*dy);dx/=Ln;dy/=Ln;float u=(x-t[0])*dx+(y-t[1])*dy,v=-(x-t[0])*dy+(y-t[1])*dx;
  if(u<-6||u>Ln+6||fabsf(v)>t[4]+16)continue;float q=(z-t[6])/t[5],p=v/t[4];float d;if(q<0)q=0;float rr=sqrtf(p*p*(1+0*q)+q*q*q*q*.35f+q*q*.65f);d=(rr-1)*mn(t[4],t[5]);r=mx(r,-(d+(w*.5f+bed)));}
 return r;}
typedef struct{float x,y,z,nx,ny,nz;unsigned char ao,sun,ju,k;}V;static V*vs;static int nv,cv;static unsigned*id;static int ni,ci;
#define OG 4.f
static unsigned char*oc;static int ox,oy,oz;
static inline int occ(float x,float y,float z){int i=(x-X0)/OG,j=(y-Y0)/OG,k=(z+8)/OG;if(i<0||j<0||i>=ox||j>=oy||k>=oz)return 0;if(k<0)return 1;return oc[((long)k*oy+j)*ox+i];}
int main(int ac,char**av){float VX=atof(av[1]);NX=atoi(av[2]);NY=atoi(av[3]);X0=atof(av[4]);Y0=atof(av[5]);FILE*f=fopen("data/tube.txt","r");if(fscanf(f,"%d",&nt)!=1)return 1;for(int i=0;i<nt;i++)for(int j=0;j<7;j++)if(fscanf(f,"%f",&tube[i][j])!=1)return 1;fclose(f);
 m1=rd("m1");T1=rd("T1");m2=rd("m2");T2=rd("T2");hole=rd("hole");bell=rd("bell");waist=rd("waist");G=rd("G");turf=rd("turf");
 float*lwo=rd("low");ox=NX/OG;oy=NY/OG;oz=45;oc=calloc((long)ox*oy*oz,1);
 for(int j=0;j<oy;j++)for(int i=0;i<ox;i++){float x=X0+(i+.5f)*OG,y=Y0+(j+.5f)*OG;Col c=col(x,y);float g=bl(lwo,x,y);for(int k=0;k<oz;k++){float z=-8+(k+.5f)*OG;oc[((long)k*oy+j)*ox+i]=z<g-1||rock(&c,x,y,z)<-.6f;}}

 if(ac>7){ // columns: what is over the low ground, every 2 m. solid at its foot, the top of that rock, then the first roof over open air and the top of everything over it
  float*lw=rd("low");int cx=NX/2,cy=NY/2;float*o=malloc(16L*cx*cy);for(int j=0;j<cy;j++)for(int i=0;i<cx;i++){float x=X0+i*2,y=Y0+j*2;Col c=col(x,y);float g=bl(lw,x,y),*q=o+4L*(j*cx+i);q[0]=q[1]=q[2]=q[3]=-99;if(mn(c.m1,c.m2)>24)continue;
   float z0=mx(g,0)+1.2f;int in=rock(&c,x,y,z0)<0;q[0]=in;float z=z0;if(in){while(z<170&&rock(&c,x,y,z)<0)z+=.8f;q[1]=z;}
   for(;z<170;z+=.8f)if(rock(&c,x,y,z)<0){if(q[2]<-90)q[2]=z;q[3]=z;}}
  f=fopen(av[7],"wb");fwrite(o,16,(long)cx*cy,f);fclose(f);return 0;}
 int B=48,gx=(NX-4)/VX,gy=(NY-4)/VX,gz=172/VX;int S=B+3;float*D=malloc(4*S*S*S);int*I=malloc(4*S*S*S);Col*C=malloc(sizeof(Col)*S*S);cv=1<<20;vs=malloc(sizeof(V)*cv);ci=1<<22;id=malloc(4L*ci);
 for(int bj=0;bj<gy;bj+=B)for(int bi=0;bi<gx;bi+=B){float lo=99;
  for(int j=0;j<S;j++)for(int i=0;i<S;i++){C[j*S+i]=col(X0+1+(bi+i-1)*VX,Y0+1+(bj+j-1)*VX);lo=mn(lo,mn(C[j*S+i].m1,C[j*S+i].m2));}if(lo>18)continue;
  for(int bk=0;bk<gz;bk+=B){int neg=0,pos=0;
   for(int k=0;k<S;k++)for(int j=0;j<S;j++)for(int i=0;i<S;i++){float v=rock(&C[j*S+i],X0+1+(bi+i-1)*VX,Y0+1+(bj+j-1)*VX,-7+(bk+k-1)*VX);D[(k*S+j)*S+i]=v;if(v<0)neg=1;else pos=1;}
   if(!neg||!pos)continue;memset(I,255,4*S*S*S);
#define A(i,j,k) D[((k)*S+(j))*S+(i)]
   for(int k=0;k<S-1;k++)for(int j=0;j<S-1;j++)for(int i=0;i<S-1;i++){float d[8];int m=0;for(int q=0;q<8;q++){d[q]=A(i+(q&1),j+(q>>1&1),k+(q>>2));if(d[q]<0)m|=1<<q;}if(!m||m==255)continue;
    float px=0,py=0,pz=0;int n=0;static const int e[12][2]={{0,1},{2,3},{4,5},{6,7},{0,2},{1,3},{4,6},{5,7},{0,4},{1,5},{2,6},{3,7}};
    for(int q=0;q<12;q++){int a=e[q][0],b=e[q][1];if((d[a]<0)==(d[b]<0))continue;float t=d[a]/(d[a]-d[b]);px+=(a&1)+t*((b&1)-(a&1));py+=(a>>1&1)+t*((b>>1&1)-(a>>1&1));pz+=(a>>2)+t*((b>>2)-(a>>2));n++;}
    px/=n;py/=n;pz/=n;if(nv==cv){cv*=2;vs=realloc(vs,sizeof(V)*cv);}V*v=vs+nv;v->x=X0+1+(bi+i-1+px)*VX;v->y=Y0+1+(bj+j-1+py)*VX;v->z=-7+(bk+k-1+pz)*VX;
    float gxx=(d[1]+d[3]+d[5]+d[7]-d[0]-d[2]-d[4]-d[6]),gyy=(d[2]+d[3]+d[6]+d[7]-d[0]-d[1]-d[4]-d[5]),gzz=(d[4]+d[5]+d[6]+d[7]-d[0]-d[1]-d[2]-d[3]);float l=sqrtf(gxx*gxx+gyy*gyy+gzz*gzz)+1e-9f;v->nx=gxx/l;v->ny=gyy/l;v->nz=gzz/l;I[(k*S+j)*S+i]=nv++;}
#define ID(i,j,k) I[((k)*S+(j))*S+(i)]
#define Q(a,b,c,d,fl) {if(ni+6>ci){ci*=2;id=realloc(id,4L*ci);}int a_=a,b_=b,c_=c,d_=d;if(fl){int t=b_;b_=d_;d_=t;}id[ni++]=a_;id[ni++]=b_;id[ni++]=c_;id[ni++]=a_;id[ni++]=c_;id[ni++]=d_;}
   for(int k=1;k<=B;k++)for(int j=1;j<=B;j++)for(int i=1;i<=B;i++){int s=A(i,j,k)<0;
    if(s!=(A(i+1,j,k)<0))Q(ID(i,j-1,k-1),ID(i,j,k-1),ID(i,j,k),ID(i,j-1,k),!s);
    if(s!=(A(i,j+1,k)<0))Q(ID(i-1,j,k-1),ID(i,j,k-1),ID(i,j,k),ID(i-1,j,k),s);
    if(s!=(A(i,j,k+1)<0))Q(ID(i-1,j-1,k),ID(i,j-1,k),ID(i,j,k),ID(i-1,j,k),!s);}
  }}
 // open sky and sun, worked out once
 static float ry[40][3];for(int i=0;i<40;i++){float z=sqrtf((i+.5f)/40),r=sqrtf(1-z*z),a=i*2.39996f;ry[i][0]=r*cosf(a);ry[i][1]=r*sinf(a);ry[i][2]=z;}float sn[3]={.47f,-.52f,.713f};
 for(int i=0;i<nv;i++){V*v=vs+i;float t[3],b[3],n[3]={v->nx,v->ny,v->nz};float h=fabsf(n[2])<.9f?1:0;t[0]=h?-n[1]:1;t[1]=h?n[0]:0;t[2]=h?0:-n[0]/(fabsf(n[2])+1e-6f)*(n[2]>0?1:-1);float l=sqrtf(t[0]*t[0]+t[1]*t[1]+t[2]*t[2]);t[0]/=l;t[1]/=l;t[2]/=l;b[0]=n[1]*t[2]-n[2]*t[1];b[1]=n[2]*t[0]-n[0]*t[2];b[2]=n[0]*t[1]-n[1]*t[0];
  float o=0,W=0;for(int q=0;q<40;q++){float d[3];for(int a=0;a<3;a++)d[a]=t[a]*ry[q][0]+b[a]*ry[q][1]+n[a]*ry[q][2];float wt=d[2]>0?1:.45f;W+=wt;float s=5;int hit=0;if(d[2]<0&&v->z+d[2]*90<0){}for(;s<130;s+=s<30?4:9){float zz=v->z+d[2]*s;if(zz<-2||zz>172)break;if(occ(v->x+d[0]*s,v->y+d[1]*s,zz)){hit=1;break;}}if(!hit)o+=wt;}
  v->ao=255*cl(o/W*1.12f,0.03f,1);int hit=0;for(float s=6;s<260;s+=4)if(occ(v->x+n[0]*2+sn[0]*s,v->y+n[1]*2+sn[1]*s,v->z+sn[2]*s)){hit=1;break;}v->sun=hit?0:255;v->ju=0;v->k=255;}
 f=fopen(av[6],"wb");fwrite(&nv,4,1,f);fwrite(&ni,4,1,f);fwrite(vs,sizeof(V),nv,f);fwrite(id,4,ni,f);fclose(f);printf("rock verts %d tris %d\n",nv,ni/3);
f=fopen("data/occ.u8","wb");fwrite(oc,1,(long)ox*oy*oz,f);fclose(f);return 0;}
