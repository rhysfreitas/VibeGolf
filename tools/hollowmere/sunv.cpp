#include <cmath>
#include <cstdint>
#include <algorithm>
typedef float f;
extern "C" void sunv(const f*A,int nx,int ny,int nz,f x0,f y0,f z0,f s,const f*G,const f*FS,int w,int h,f mx,f my,const f*sun,uint8_t*out){
 auto at=[&](f x,f y,f z)->f{x=(x-x0)/s;y=(y-y0)/s;z=(z-z0)/s;if(z>=nz-1)return 30;int i=x,j=y,k=z;if(x<0||y<0||z<0||i>=nx-1||j>=ny-1)return 9;x-=i;y-=j;z-=k;const f*p=A+((size_t)k*ny+j)*nx+i;size_t Y=nx,Z=(size_t)nx*ny;auto L=[](f a,f b,f t){return a+(b-a)*t;};return L(L(L(p[0],p[1],x),L(p[Y],p[Y+1],x),y),L(L(p[Z],p[Z+1],x),L(p[Z+Y],p[Z+Y+1],x),y),z);};
 auto bil=[&](const f*F,f x,f y){int a=std::min(w-2,std::max(0,(int)x)),b=std::min(h-2,std::max(0,(int)y));f u=x-a,v=y-b;const f*p=F+b*w+a;return (p[0]*(1-u)+p[1]*u)*(1-v)+(p[w]*(1-u)+p[w+1]*u)*v;};
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<h*2;j++)for(int i=0;i<w*2;i++)for(int k=0;k<2;k++){f gx=i*.5f-.25f,gy=j*.5f-.25f;f x=gx+mx,y=gy+my,z=bil(k?FS:G,gx,gy)+1.1f;f r=1,t=2.2f;if(at(x,y,z+2)<-.5f){out[(j*w*2+i)*2+k]=0;continue;}
   for(int q=0;q<120;q++){f d=at(x+sun[0]*t,y+sun[1]*t,z+sun[2]*t);if(d<.05f){r=0;break;}r=std::min(r,14*d/t);t+=std::max(d*.6f,.7f);if(z+sun[2]*t>192)break;}
   r=std::min(1.f,std::max(0.f,r));out[(j*w*2+i)*2+k]=(uint8_t)(255*r*r*(3-2*r));}}
