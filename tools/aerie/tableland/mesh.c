// The rock as one 3D shape per layer: straight joints, level beds, broken roots hanging below. Surface nets.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
static int NX,NY;static float X0,Y0;typedef struct{float*m,*T,*D,*t,*J,*u;}Lay;static Lay Ls[3];
static float*rd(const char*n,int l){char p[99];sprintf(p,"data/%s%d.f32",n,l);FILE*f=fopen(p,"rb");float*a=malloc(4L*NX*NY);if(!f||fread(a,4,(long)NX*NY,f)==0)exit(1);fclose(f);return a;}
static inline float bl(const float*A,float x,float y){x-=X0;y-=Y0;if(x<0)x=0;if(y<0)y=0;if(x>NX-1.01f)x=NX-1.01f;if(y>NY-1.01f)y=NY-1.01f;int i=x,j=y;float u=x-i,v=y-j;const float*p=A+(long)j*NX+i;return(p[0]*(1-u)+p[1]*u)*(1-v)+(p[NX]*(1-u)+p[NX+1]*u)*v;}
static inline float hs(int x,int y,int z){unsigned h=x*374761393u+y*668265263u+z*2246822519u;h=(h^(h>>13))*1274126177u;h^=h>>16;h*=2654435761u;h^=h>>15;return(h&0xffff)/65535.f;}
static inline float cl(float a,float l,float h){return a<l?l:a>h?h:a;}static inline float mx(float a,float b){return a>b?a:b;}static inline float mn(float a,float b){return a<b?a:b;}
#define L_(a,b,t) ((a)+((b)-(a))*(t))
static inline float n3(float x,float y,float z,float k){int i=floorf(x),j=floorf(y),q=floorf(z);float u=x-i,v=y-j,w=z-q;   // k: how sharp the step from one column to the next is
#define FD(u) {u=cl((u-.5f)*k+.5f,0,1);u=u*u*(3-2*u);}
 FD(u)FD(v)FD(w) return L_(L_(L_(hs(i,j,q),hs(i+1,j,q),u),L_(hs(i,j+1,q),hs(i+1,j+1,q),u),v),L_(L_(hs(i,j,q+1),hs(i+1,j,q+1),u),L_(hs(i,j+1,q+1),hs(i+1,j+1,q+1),u),v),w);}
typedef struct{float m,T,D,t,J,u,a,b;}Col;
static Col col(int l,float x,float y){Lay*q=Ls+l;Col c;c.m=bl(q->m,x,y);c.T=bl(q->T,x,y);c.D=bl(q->D,x,y);c.t=bl(q->t,x,y);c.J=bl(q->J,x,y);c.u=bl(q->u,x,y);c.a=x*.940f+y*.342f;c.b=-x*.139f+y*.990f;return c;}
static inline float wall(const Col*c,float z){float a=c->a,b=c->b;
 float w=8.5f*(n3(a/19,b/15,z/46+.3f*hs((int)floorf(a/19),(int)floorf(b/15),3),3.2f)-.5f)+3.4f*(n3(a/6.4f+7,b/5.2f,z/13,3.f)-.5f)+1.3f*(n3(a/2.6f,b/2.3f+5,z/5,2.4f)-.5f);
 w+=2.6f*(n3(3.3f,7.1f,z/9.5f,4)-.5f)+1.3f*(n3(1.3f,2.1f,z/3.1f,4)-.5f);return w;}
static float rock(int l,const Col*c,float x,float y,float z){
 if(c->m>17)return c->m;float d=c->T-z;if(d<-6)return -d;
 float am=cl((c->u-.5f)/8.f,.10f,1.f);am=L_(am,1.f,cl((d-5)/14,0,1));float w=wall(c,z)*am;
 float r1=c->m+w+.075f*mx(0,d-10)+1.2f*am*cl(1-fabsf(d-5)/4,0,1);
 float T=c->T;if(c->J>.05f){float q=wall(c,z)*.8f*c->J;T=bl(Ls[l].T,x+q*.7f,y+q*.7f);}
 float in=cl(-(c->m)/16.f,0,1);
 float zb=c->T-c->t-c->D-in*(c->D*1.45f*(n3(c->a/21+3,c->b/17,.5f,6)-.45f)+15.f*(n3(c->a/9.5f+11,c->b/8,.5f,4.5f)-.5f)+5.f*(n3(c->a/3.8f,c->b/3.4f,.5f,3)-.5f))-(1-in)*5.f*(n3(c->a/9.5f,c->b/8,.5f,4)-.5f);
 return mx(mx(r1,(z-T+.45f)),(zb-z)*.7f);}
typedef struct{float x,y,z,nx,ny,nz;unsigned char ao,sun,ju,k;}V;static V*vs;static long nv,cv,ni,ci;static unsigned*id;
#define OG 4.f
#define OZ 94
#define Z0 -170.f
static unsigned char*oc;static int ox,oy;
static inline int occ(float x,float y,float z){int i=(x-X0)/OG,j=(y-Y0)/OG,k=(z-Z0)/OG;if(i<0||j<0||k<0||i>=ox||j>=oy||k>=OZ)return 0;return oc[((long)k*oy+j)*ox+i];}
int main(int ac,char**av){float VX=atof(av[1]);NX=atoi(av[2]);NY=atoi(av[3]);X0=atof(av[4]);Y0=atof(av[5]);for(int l=0;l<3;l++){Ls[l]=(Lay){rd("m",l),rd("T",l),rd("D",l),rd("t",l),rd("J",l),rd("u",l)};}
 ox=NX/OG;oy=NY/OG;oc=calloc((long)ox*oy*OZ,1);
 for(int l=0;l<3;l++){
#pragma omp parallel for schedule(dynamic,8)
  for(int j=0;j<oy;j++)for(int i=0;i<ox;i++){float x=X0+(i+.5f)*OG,y=Y0+(j+.5f)*OG;Col c=col(l,x,y);if(c.m>8)continue;for(int k=0;k<OZ;k++){float z=Z0+(k+.5f)*OG;if(rock(l,&c,x,y,z)<-.5f)oc[((long)k*oy+j)*ox+i]=1;}}
  float*E=malloc(4L*NX*NY);
#pragma omp parallel for schedule(dynamic,16)
  for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){float x=X0+i,y=Y0+j;Col c=col(l,x,y);float am=cl((c.u-.5f)/8.f,.10f,1.f);E[(long)j*NX+i]=c.m>17?c.m:c.m+wall(&c,c.T-.6f)*am;}
  char p[99];sprintf(p,"data/edge%d.f32",l);FILE*f=fopen(p,"wb");fwrite(E,4,(long)NX*NY,f);fclose(f);free(E);}
 for(int l=1;l<3;l++){int nx=NX/2,ny=NY/2;float*Q=malloc(8L*nx*ny);
#pragma omp parallel for schedule(dynamic,8)
  for(int j=0;j<ny;j++)for(int i=0;i<nx;i++){float x=X0+i*2,y=Y0+j*2,lo=-999,hi=-999;Col c=col(l,x,y);if(c.m<8)for(float z=-185;z<175;z+=1.5f)if(rock(l,&c,x,y,z)<0){if(lo<-900)lo=z;hi=z;}Q[2L*(j*nx+i)]=lo;Q[2L*(j*nx+i)+1]=hi;}
  char p[99];sprintf(p,"data/cols%d.f32",l);FILE*f=fopen(p,"wb");fwrite(Q,8,(long)nx*ny,f);fclose(f);free(Q);}
 FILE*f=fopen("data/occ.u8","wb");fwrite(oc,1,(long)ox*oy*OZ,f);fclose(f);
 int B=40,S=B+3,gx=(NX-4)/VX,gy=(NY-4)/VX,gz=360/VX;float zz0=-190;
 static float ry[40][3];for(int i=0;i<40;i++){float z=sqrtf((i+.5f)/40),r=sqrtf(1-z*z),a=i*2.39996f;ry[i][0]=r*cosf(a);ry[i][1]=r*sinf(a);ry[i][2]=z;}
 float sn[3]={.50f,-.61f,.616f};
 for(int l=0;l<3;l++){nv=ni=0;cv=1<<21;vs=malloc(sizeof(V)*cv);ci=1<<23;id=malloc(4L*ci);int nbx=(gx+B-1)/B,nby=(gy+B-1)/B;
#pragma omp parallel
 {float*D=malloc(4*S*S*S);int*I=malloc(4*S*S*S);Col*C=malloc(sizeof(Col)*S*S);V*lv=malloc(sizeof(V)*400000);unsigned*li=malloc(4*2400000);
#pragma omp for schedule(dynamic,1)
 for(int bq=0;bq<nbx*nby;bq++){int bi=(bq%nbx)*B,bj=(bq/nbx)*B;float lo=99,hi=-999,bt=999;
  for(int j=0;j<S;j++)for(int i=0;i<S;i++){Col*c=C+j*S+i;*c=col(l,X0+1+(bi+i-1)*VX,Y0+1+(bj+j-1)*VX);lo=mn(lo,c->m);if(c->m<18){hi=mx(hi,c->T);bt=mn(bt,c->T-c->t-c->D*2.2f-22);}}if(lo>14)continue;
  for(int bk=0;bk<gz;bk+=B){float za=zz0+(bk-1)*VX,zb=zz0+(bk+B+2)*VX;if(za>hi+4||zb<bt)continue;int neg=0,pos=0;
   for(int k=0;k<S;k++)for(int j=0;j<S;j++)for(int i=0;i<S;i++){float v=rock(l,&C[j*S+i],X0+1+(bi+i-1)*VX,Y0+1+(bj+j-1)*VX,zz0+(bk+k-1)*VX);D[(k*S+j)*S+i]=v;if(v<0)neg=1;else pos=1;}
   if(!neg||!pos)continue;memset(I,255,4*S*S*S);long n0=0,m0=0;
#define A(i,j,k) D[((k)*S+(j))*S+(i)]
   for(int k=0;k<S-1;k++)for(int j=0;j<S-1;j++)for(int i=0;i<S-1;i++){float d[8];int m=0;for(int q=0;q<8;q++){d[q]=A(i+(q&1),j+(q>>1&1),k+(q>>2));if(d[q]<0)m|=1<<q;}if(!m||m==255)continue;
    float px=0,py=0,pz=0;int n=0;static const int e[12][2]={{0,1},{2,3},{4,5},{6,7},{0,2},{1,3},{4,6},{5,7},{0,4},{1,5},{2,6},{3,7}};
    for(int q=0;q<12;q++){int a=e[q][0],b=e[q][1];if((d[a]<0)==(d[b]<0))continue;float t=d[a]/(d[a]-d[b]);px+=(a&1)+t*((b&1)-(a&1));py+=(a>>1&1)+t*((b>>1&1)-(a>>1&1));pz+=(a>>2)+t*((b>>2)-(a>>2));n++;}
    px/=n;py/=n;pz/=n;V*v=lv+n0;v->x=X0+1+(bi+i-1+px)*VX;v->y=Y0+1+(bj+j-1+py)*VX;v->z=zz0+(bk+k-1+pz)*VX;
    float gxx=(d[1]+d[3]+d[5]+d[7]-d[0]-d[2]-d[4]-d[6]),gyy=(d[2]+d[3]+d[6]+d[7]-d[0]-d[1]-d[4]-d[5]),gzz=(d[4]+d[5]+d[6]+d[7]-d[0]-d[1]-d[2]-d[3]);float L=sqrtf(gxx*gxx+gyy*gyy+gzz*gzz)+1e-9f;v->nx=gxx/L;v->ny=gyy/L;v->nz=gzz/L;I[(k*S+j)*S+i]=n0++;}
#define ID(i,j,k) I[((k)*S+(j))*S+(i)]
#define Q(a,b,c,d,fl) {int a_=a,b_=b,c_=c,d_=d;if(fl){int t=b_;b_=d_;d_=t;}li[m0++]=a_;li[m0++]=b_;li[m0++]=c_;li[m0++]=a_;li[m0++]=c_;li[m0++]=d_;}
   for(int k=1;k<=B;k++)for(int j=1;j<=B;j++)for(int i=1;i<=B;i++){int s=A(i,j,k)<0;
    if(s!=(A(i+1,j,k)<0))Q(ID(i,j-1,k-1),ID(i,j,k-1),ID(i,j,k),ID(i,j-1,k),!s);
    if(s!=(A(i,j+1,k)<0))Q(ID(i-1,j,k-1),ID(i,j,k-1),ID(i,j,k),ID(i-1,j,k),s);
    if(s!=(A(i,j,k+1)<0))Q(ID(i-1,j-1,k),ID(i,j-1,k),ID(i,j,k),ID(i-1,j,k),!s);}
   for(long i=0;i<n0;i++){V*v=lv+i;float t[3],b[3],n[3]={v->nx,v->ny,v->nz};if(fabsf(n[2])<.9f){t[0]=-n[1];t[1]=n[0];t[2]=0;}else{t[0]=1;t[1]=0;t[2]=-n[0]/n[2];}float L=sqrtf(t[0]*t[0]+t[1]*t[1]+t[2]*t[2]);t[0]/=L;t[1]/=L;t[2]/=L;b[0]=n[1]*t[2]-n[2]*t[1];b[1]=n[2]*t[0]-n[0]*t[2];b[2]=n[0]*t[1]-n[1]*t[0];
    float o=0,W=0;for(int q=0;q<40;q++){float d[3];for(int a=0;a<3;a++)d[a]=t[a]*ry[q][0]+b[a]*ry[q][1]+n[a]*ry[q][2];float wt=d[2]>0?1:.6f;W+=wt;int hit=0;for(float s=6;s<150;s+=s<30?4:9)if(occ(v->x+d[0]*s,v->y+d[1]*s,v->z+d[2]*s)){hit=1;break;}if(!hit)o+=wt;}
    v->ao=255*cl(o/W*1.12f,.03f,1);int hit=0;for(float s=6;s<330;s+=4)if(occ(v->x+n[0]*2+sn[0]*s,v->y+n[1]*2+sn[1]*s,v->z+n[2]*2+sn[2]*s)){hit=1;break;}v->sun=hit?0:255;v->ju=0;v->k=255;}
#pragma omp critical
   {while(nv+n0>cv){cv*=2;vs=realloc(vs,sizeof(V)*cv);}while(ni+m0>ci){ci*=2;id=realloc(id,4L*ci);}memcpy(vs+nv,lv,sizeof(V)*n0);for(long i=0;i<m0;i++)id[ni+i]=li[i]+nv;nv+=n0;ni+=m0;}
  }}}
 char p[99];sprintf(p,"%s%d.bin",av[6],l);f=fopen(p,"wb");int a=nv,b=ni;fwrite(&a,4,1,f);fwrite(&b,4,1,f);fwrite(vs,sizeof(V),nv,f);fwrite(id,4,ni,f);fclose(f);printf("layer %d verts %ld tris %ld\n",l,nv,ni/3);free(vs);free(id);}
 return 0;}
