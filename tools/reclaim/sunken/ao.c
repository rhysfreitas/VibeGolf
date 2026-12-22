#include <math.h>
#include <stdlib.h>
// open sky at each point of a coarse 3D grid, over a height map
void ao(const float*H,int w,int h,float s,float x0,float y0,int nx,int ny,int nz,float gs,float z0,float zs,unsigned char*out){
 #pragma omp parallel for schedule(dynamic)
 for(int k=0;k<nz;k++)for(int j=0;j<ny;j++)for(int i=0;i<nx;i++){float X=x0+i*gs,Y=y0+j*gs,Z=z0+k*zs,sum=0;
  for(int a=0;a<16;a++){float c=cosf(a*.3927f+.1f),n=sinf(a*.3927f+.1f),m=0;for(float t=3;t<230;t*=1.22f){int u=(int)((X+c*t)/s),v=(int)((Y+n*t)/s);if(u<0||v<0||u>=w||v>=h)break;float e=(H[v*w+u]-Z)/t;if(e>m)m=e;}sum+=1/(1+m*m);}
  out[(k*ny+j)*nx+i]=(unsigned char)(255*sum/16);}}
void quad(const float*L,const unsigned char*want,int w,int h,float tol,int*out,int*n){int c=0;
 for(int by=0;by+16<h;by+=16)for(int bx=0;bx+16<w;bx+=16){int st[256][3],p=0;st[p][0]=bx;st[p][1]=by;st[p++][2]=16;
  while(p){p--;int x=st[p][0],y=st[p][1],s=st[p][2];int ok=1,any=0;float a=L[y*w+x],b=L[y*w+x+s],d=L[(y+s)*w+x],e=L[(y+s)*w+x+s];
   for(int j=0;j<=s;j++)for(int i=0;i<=s;i++){float u=(float)i/s,v=(float)j/s,z=(a*(1-u)+b*u)*(1-v)+(d*(1-u)+e*u)*v;if(want[(y+j)*w+x+i])any=1;if(fabsf(z-L[(y+j)*w+x+i])>tol)ok=0;}
   if(s>1&&!ok){int g=s/2;for(int q=0;q<4;q++){st[p][0]=x+(q&1)*g;st[p][1]=y+(q>>1)*g;st[p++][2]=g;}continue;}
   if(any){out[c*3]=x;out[c*3+1]=y;out[c*3+2]=s;c++;}}}
 *n=c;}
