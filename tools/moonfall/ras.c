// Quads with a twig on each, seen straight on (orthographic): how light, which way it faces, how near. gcc -O3 -march=native -ffast-math -shared -fPIC
#include <math.h>
void ras(int n,const float*Q,const float*U,const float*N,const float*T,const unsigned char*tx,int ts,int W,int H,const float*R,float x0,float y0,float k,float*Z,float*O){
 // Q n*4*3 corners, U n*4*2, N n*3 facing, T n*3 along, tx ts*ts*4 (nx ny lum alpha), R 3x3 rows right,up,toward; O W*H*5: lum, world normal, id
 for(int q=0;q<n;q++){float P[4][3];for(int i=0;i<4;i++)for(int j=0;j<3;j++)P[i][j]=R[j*3]*Q[q*12+i*3]+R[j*3+1]*Q[q*12+i*3+1]+R[j*3+2]*Q[q*12+i*3+2];
  float nx=N[q*3],ny=N[q*3+1],nz=N[q*3+2],tx0=T[q*3],ty0=T[q*3+1],tz0=T[q*3+2];float f=(R[6]*nx+R[7]*ny+R[8]*nz)<0?-1:1;float bx=ny*tz0-nz*ty0,by=nz*tx0-nx*tz0,bz=nx*ty0-ny*tx0;
  for(int h=0;h<2;h++){int a=0,b=h?2:1,c=h?3:2;float ax=(P[a][0]-x0)*k,ay=(y0-P[a][1])*k,Bx=(P[b][0]-x0)*k,By=(y0-P[b][1])*k,cx=(P[c][0]-x0)*k,cy=(y0-P[c][1])*k,ar=(Bx-ax)*(cy-ay)-(By-ay)*(cx-ax);if(fabsf(ar)<1e-6)continue;
   int X0=floorf(fminf(ax,fminf(Bx,cx))),X1=ceilf(fmaxf(ax,fmaxf(Bx,cx))),Y0=floorf(fminf(ay,fminf(By,cy))),Y1=ceilf(fmaxf(ay,fmaxf(By,cy)));if(X0<0)X0=0;if(Y0<0)Y0=0;if(X1>W)X1=W;if(Y1>H)Y1=H;
   for(int y=Y0;y<Y1;y++)for(int x=X0;x<X1;x++){float px=x+.5f,py=y+.5f,v=((px-ax)*(cy-ay)-(py-ay)*(cx-ax))/ar,w=((Bx-ax)*(py-ay)-(By-ay)*(px-ax))/ar,u=1-v-w;if(u<0||v<0||w<0)continue;float z=u*P[a][2]+v*P[b][2]+w*P[c][2];float*zz=Z+y*W+x;if(z<=*zz)continue;
    float s=u*U[q*8+a*2]+v*U[q*8+b*2]+w*U[q*8+c*2],t=u*U[q*8+a*2+1]+v*U[q*8+b*2+1]+w*U[q*8+c*2+1];int i=s*ts,j=t*ts;if(i<0||j<0||i>=ts||j>=ts)continue;const unsigned char*e=tx+4*(j*ts+i);if(e[3]<110)continue;*zz=z;float mx=e[0]/127.5f-1,my=e[1]/127.5f-1,mz=.7f*f;float*o=O+5*(y*W+x);o[0]=e[2]/255.f;o[1]=nx*mz+bx*mx+tx0*my;o[2]=ny*mz+by*mx+ty0*my;o[3]=nz*mz+bz*mx+tz0*my;o[4]=q;}}}}
