// The rock as one 3D shape, broken along its joints: every face steps in and out by whole blocks. Surface nets.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define ZB (-38.f)
#define ZT 128.f
static int NX,NY,ns;static float *mf,*Tf,*m1,*T1,*m2,*T2,*G,*turf,*low,*nw;static float sh[40][8];
static const char*DIR="data";
static float*rd(const char*n){char p[199];sprintf(p,"%s/%s.f32",DIR,n);FILE*f=fopen(p,"rb");float*a=malloc(4L*NX*NY);if(fread(a,4,(long)NX*NY,f)==0)exit(1);fclose(f);return a;}
static inline float bl(const float*A,float x,float y){if(x<0)x=0;if(y<0)y=0;if(x>NX-1.01f)x=NX-1.01f;if(y>NY-1.01f)y=NY-1.01f;int i=x,j=y;float u=x-i,v=y-j;const float*p=A+(long)j*NX+i;return(p[0]*(1-u)+p[1]*u)*(1-v)+(p[NX]*(1-u)+p[NX+1]*u)*v;}
static inline float hs(int x,int y,int z){unsigned h=x*374761393u+y*668265263u+z*1274126177u+977;h=(h^(h>>13))*1274126177u;h^=h>>16;h*=2246822519u;h^=h>>13;return(h&0xffff)/65535.f;}
static inline float vn(float x,float y,float z){int i=floorf(x),j=floorf(y),k=floorf(z);float u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
#define L(a,b,t) ((a)+((b)-(a))*(t))
 return L(L(L(hs(i,j,k),hs(i+1,j,k),u),L(hs(i,j+1,k),hs(i+1,j+1,k),u),v),L(L(hs(i,j,k+1),hs(i+1,j,k+1),u),L(hs(i,j+1,k+1),hs(i+1,j+1,k+1),u),v),w);}
typedef struct{float mf,Tf,m1,T1,m2,T2,t,w;}Col;
static Col col(float x,float y){Col c={bl(mf,x,y),bl(Tf,x,y),bl(m1,x,y),bl(T1,x,y),bl(m2,x,y),bl(T2,x,y),bl(turf,x,y),bl(nw,x,y)};return c;}
static inline float mx(float a,float b){return a>b?a:b;}static inline float mn(float a,float b){return a<b?a:b;}
static inline float cl(float a,float l,float h){return a<l?l:a>h?h:a;}
static inline float block(float a,float b,float z,float s,float hz,int k){int i=floorf(a/s),j=floorf(b/s);return hs(i,j,(int)floorf((z+60+hz*hs(i,j,k))/hz)*7+k)-.5f;}
static float shard(float x,float y,float z){float r=99;for(int i=0;i<ns;i++){float*s=sh[i];float dx=x-s[0],dy=y-s[1];if(dx*dx+dy*dy>(s[3]+25)*(s[3]+25))continue;float a=s[2]*.0174533f,c=cosf(a),q=sinf(a),u=dx*c+dy*q,v=-dx*q+dy*c,h=(z-s[7])/s[5];v+=(hs(i,3,1)-.5f)*.016f*(u*u-s[3]*s[3]*.4f)+2.2f*(vn(u/9+i*7,z/16,i)-.5f)*mn(1,s[4]/3);
  float hh=cl(h,0,1),L=s[3]*(1-.62f*hh),T=s[4]*(1.15f-.62f*hh);float jg=(.8f*block(u,v+50,z,5.5f,13,3)+2.f*(vn(u/5,v/5+i*5,z/8)-.5f))*mn(1,s[4]/3.5f);T+=2.4f*expf(-cl(h,0,9)*7)*mn(1,s[4]/3);L+=5.f*expf(-cl(h,0,9)*6);u-=s[6]*hh;
  float cut=(z-s[7])-s[5]*(1-.34f*fabsf((u-s[6]*.4f)/s[3])-.18f*(u/s[3])+.10f*jg);r=mn(r,mx(mx(fabsf(u)-L+jg*1.4f,fabsf(v)-T+jg*.55f),cut*.8f));}return r;}
static float rock(const Col*c,float x,float y,float z){
 float b=mn(c->mf,mn(c->m1,c->m2)),sd=shard(x,y,z);if(b>13)return mn(b,sd);
 float wa=c->w,qx=x+wa*(15*(vn(x/33,y/33,z/70)-.5f)+5*(vn(x/11,y/11+7,z/26)-.5f)),qy=y+wa*(15*(vn(x/33+31,y/33,z/70)-.5f)+5*(vn(x/11+9,y/11,z/26)-.5f));   // where the land has weathered the joints wander
 float A=qx*1.0353f,B=qy-qx*.268f;
 float big=12.f*block(A,B,z,25,52,1),mid=5.4f*block(A+7,B+3,z,11.3f,21,2),sm=2.1f*block(A+2,B+5,z,4.7f,8,5);
 float bed=1.5f*(hs(3,9,(int)floorf((z+60)/7.1f))-.5f)+.8f*(hs(5,2,(int)floorf((z+60)/2.6f))-.5f),n=1.2f*(vn(x/3.7f,y/3.7f,z/4.f)-.5f);
 if(wa>.01f){float f1=vn(x/21,y/21,z/75)-.5f,f2=vn(x/8.5f,y/8.5f,z/34)-.5f,fl=1-fabsf(2*vn(x/7.f+40,y/7.f,z/90)-1);   // worn faces: bays, buttresses and flutes more than steps
  big=big*(1-.62f*wa)+wa*11*f1;mid=mid*(1-.45f*wa)+wa*5.5f*f2;sm=sm*(1-.35f*wa)-wa*2.4f*(fl-.5f);}
 float k=cl((c->t+1)/15,.10f,1),w=big+mid+sm+bed*1.5f+n;
 float batter=cl((c->T1-z)/90.f,0,1)*-3.f;
 float rf=mx(c->mf+(mid*.9f+sm+bed+n+big*.35f)*k,z-c->Tf),r1=mx(c->m1+(w+batter)*k,z-c->T1),r2=mx(c->m2+(mid*.8f+sm+bed+n+big*.25f)*k,z-c->T2);
 return mn(mn(rf,sd),mn(r1,r2));}
typedef struct{float x,y,z,nx,ny,nz;unsigned char ao,sun,ju,k;}V;static V*vs;static int nv,cv;static unsigned*id;static int ni,ci;
#define OG 4.f
static unsigned char*oc;static int ox,oy,oz;
static inline int occ(float x,float y,float z){int i=x/OG,j=y/OG,k=(z-ZB)/OG;if(x<0||y<0||i>=ox||j>=oy||k>=oz)return 0;if(z<ZB)return 1;return oc[((long)k*oy+j)*ox+i];}
int main(int ac,char**av){float VX=atof(av[1]);NX=atoi(av[2]);NY=atoi(av[3]);if(getenv("LV"))DIR=getenv("LV");char pp[199];sprintf(pp,"%s/shard.txt",DIR);FILE*f=fopen(pp,"r");if(fscanf(f,"%d",&ns)!=1)return 1;for(int i=0;i<ns;i++)for(int j=0;j<8;j++)if(fscanf(f,"%f",&sh[i][j])!=1)return 1;fclose(f);
 mf=rd("mf");Tf=rd("Tf");m1=rd("m1");T1=rd("T1");m2=rd("m2");T2=rd("T2");G=rd("G");turf=rd("turf");low=rd("low");nw=rd("nw");
 ox=NX/OG;oy=NY/OG;oz=(ZT-ZB)/OG+1;oc=calloc((long)ox*oy*oz,1);
 for(int j=0;j<oy;j++)for(int i=0;i<ox;i++){float x=(i+.5f)*OG,y=(j+.5f)*OG;Col c=col(x,y);float g=bl(low,x,y);for(int k=0;k<oz;k++){float z=ZB+(k+.5f)*OG;oc[((long)k*oy+j)*ox+i]=z<g-1||rock(&c,x,y,z)<-.4f;}}
 if(ac>5){ // columns, every metre: what a ball meets there. [0] 0 on low ground, 1 on top of its level, 2 on or in a wall; [1] the height it stands at; [2],[3] rock hanging over that: from, to
  float*bed=rd("bed"),*lev=rd("lev"),*o=malloc(16L*NX*NY);
  for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){float x=i,y=j;Col c=col(x,y);long k=(long)j*NX+i;float g=G[k],*q=o+4*k,z;int L=lev[k]+.5f;q[2]=q[3]=-99;
   if(L>=1&&rock(&c,x,y,g-1.6f)<0){q[0]=1;q[1]=g;}else{q[0]=0;q[1]=L>=2?low[k]:L==1?bed[k]:g;}
   z=q[1]+1.3f;if(rock(&c,x,y,z)<0){while(z<ZT&&rock(&c,x,y,z)<0)z+=.5f;q[0]=2;q[1]=z;}
   for(z+=.6f;z<ZT;z+=.6f)if(rock(&c,x,y,z)<0){if(q[2]<-90)q[2]=z;q[3]=z;}
   if(q[0]==0&&L>=2&&q[2]<-90){}
  }
  f=fopen(av[5],"wb");fwrite(o,16,(long)NX*NY,f);fclose(f);return 0;}
 int B=48,gx=(NX-4)/VX,gy=(NY-4)/VX,gz=(ZT-ZB)/VX;int S=B+3;float*D=malloc(4*S*S*S);int*I=malloc(4*S*S*S);Col*C=malloc(sizeof(Col)*S*S);cv=1<<20;vs=malloc(sizeof(V)*cv);ci=1<<22;id=malloc(4L*ci);
 for(int bj=0;bj<gy;bj+=B)for(int bi=0;bi<gx;bi+=B){
  for(int j=0;j<S;j++)for(int i=0;i<S;i++)C[j*S+i]=col(1+(bi+i-1)*VX,1+(bj+j-1)*VX);
  for(int bk=0;bk<gz;bk+=B){int neg=0,pos=0;
   for(int k=0;k<S;k++)for(int j=0;j<S;j++)for(int i=0;i<S;i++){float v=rock(&C[j*S+i],1+(bi+i-1)*VX,1+(bj+j-1)*VX,ZB+(bk+k-1)*VX);D[(k*S+j)*S+i]=v;if(v<0)neg=1;else pos=1;}
   if(!neg||!pos)continue;memset(I,255,4*S*S*S);
#define A_(i,j,k) D[((k)*S+(j))*S+(i)]
   for(int k=0;k<S-1;k++)for(int j=0;j<S-1;j++)for(int i=0;i<S-1;i++){float d[8];int m=0;for(int q=0;q<8;q++){d[q]=A_(i+(q&1),j+(q>>1&1),k+(q>>2));if(d[q]<0)m|=1<<q;}if(!m||m==255)continue;
    float px=0,py=0,pz=0;int n=0;static const int e[12][2]={{0,1},{2,3},{4,5},{6,7},{0,2},{1,3},{4,6},{5,7},{0,4},{1,5},{2,6},{3,7}};
    for(int q=0;q<12;q++){int a=e[q][0],b=e[q][1];if((d[a]<0)==(d[b]<0))continue;float t=d[a]/(d[a]-d[b]);px+=(a&1)+t*((b&1)-(a&1));py+=(a>>1&1)+t*((b>>1&1)-(a>>1&1));pz+=(a>>2)+t*((b>>2)-(a>>2));n++;}
    px/=n;py/=n;pz/=n;if(nv==cv){cv*=2;vs=realloc(vs,sizeof(V)*cv);}V*v=vs+nv;v->x=1+(bi+i-1+px)*VX;v->y=1+(bj+j-1+py)*VX;v->z=ZB+(bk+k-1+pz)*VX;v->nx=v->ny=v->nz=0;I[(k*S+j)*S+i]=nv++;}
#define ID(i,j,k) I[((k)*S+(j))*S+(i)]
#define Q(a,b,c,d,fl) {if(ni+6>ci){ci*=2;id=realloc(id,4L*ci);}int a_=a,b_=b,c_=c,d_=d;if(fl){int t=b_;b_=d_;d_=t;}id[ni++]=a_;id[ni++]=b_;id[ni++]=c_;id[ni++]=a_;id[ni++]=c_;id[ni++]=d_;}
   for(int k=1;k<=B;k++)for(int j=1;j<=B;j++)for(int i=1;i<=B;i++){int s=A_(i,j,k)<0;
    if(s!=(A_(i+1,j,k)<0))Q(ID(i,j-1,k-1),ID(i,j,k-1),ID(i,j,k),ID(i,j-1,k),!s);
    if(s!=(A_(i,j+1,k)<0))Q(ID(i-1,j,k-1),ID(i,j,k-1),ID(i,j,k),ID(i-1,j,k),s);
    if(s!=(A_(i,j,k+1)<0))Q(ID(i-1,j-1,k),ID(i,j-1,k),ID(i,j,k),ID(i-1,j,k),!s);}
   // normals from the true faces: flat blocks stay flat
   }}
 for(int i=0;i<ni;i+=3){V*a=vs+id[i],*b=vs+id[i+1],*c=vs+id[i+2];float ux=b->x-a->x,uy=b->y-a->y,uz=b->z-a->z,vx=c->x-a->x,vy=c->y-a->y,vz=c->z-a->z,nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;V*q[3]={a,b,c};for(int k=0;k<3;k++){q[k]->nx+=nx;q[k]->ny+=ny;q[k]->nz+=nz;}}
 static float ry[40][3];for(int i=0;i<40;i++){float z=sqrtf((i+.5f)/40),r=sqrtf(1-z*z),a=i*2.39996f;ry[i][0]=r*cosf(a);ry[i][1]=r*sinf(a);ry[i][2]=z;}float sn[3]={-.55f,-.60f,.58f};
 for(int i=0;i<nv;i++){V*v=vs+i;float l0=sqrtf(v->nx*v->nx+v->ny*v->ny+v->nz*v->nz);if(!(l0>1e-6f)){v->nx=v->ny=0;v->nz=1;l0=1;}v->nx/=l0;v->ny/=l0;v->nz/=l0;float t[3],b[3],n[3]={v->nx,v->ny,v->nz};if(fabsf(n[2])<.9f){t[0]=-n[1];t[1]=n[0];t[2]=0;}else{t[0]=1;t[1]=0;t[2]=-n[0]/n[2];}float l=sqrtf(t[0]*t[0]+t[1]*t[1]+t[2]*t[2]);t[0]/=l;t[1]/=l;t[2]/=l;b[0]=n[1]*t[2]-n[2]*t[1];b[1]=n[2]*t[0]-n[0]*t[2];b[2]=n[0]*t[1]-n[1]*t[0];
  float o=0,W=0;for(int q=0;q<40;q++){float d[3];for(int a=0;a<3;a++)d[a]=t[a]*ry[q][0]+b[a]*ry[q][1]+n[a]*ry[q][2];float wt=d[2]>0?1:.45f;W+=wt;int hit=0;for(float s=5;s<130;s+=s<30?4:9){float zz=v->z+d[2]*s;if(zz>ZT)break;if(occ(v->x+d[0]*s,v->y+d[1]*s,zz)){hit=1;break;}}if(!hit)o+=wt;}
  v->ao=255*cl(o/W*1.15f,0.05f,1);int hit=0;for(float s=6;s<260;s+=4)if(occ(v->x+n[0]*2+sn[0]*s,v->y+n[1]*2+sn[1]*s,v->z+sn[2]*s)){hit=1;break;}v->sun=hit?0:255;v->ju=0;v->k=255;}
 f=fopen(av[4],"wb");fwrite(&nv,4,1,f);fwrite(&ni,4,1,f);fwrite(vs,sizeof(V),nv,f);fwrite(id,4,ni,f);fclose(f);printf("rock verts %d tris %d\n",nv,ni/3);
 sprintf(pp,"%s/occ.u8",DIR);f=fopen(pp,"wb");fwrite(oc,1,(long)ox*oy*oz,f);fclose(f);return 0;}
