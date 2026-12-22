#include <cmath>
#include <cstdint>
#include <algorithm>
extern "C" void vis(const float*A,int nx,int ny,int nz,const float*o,float s,const float*P,int np,int rays,const float*G,const float*FS,int w,int h,float mx,float my,float cs,int cx,int cy,uint8_t*out){
 for(int p=0;p<np;p++){for(int r=0;r<rays;r++){float z=1-2*(r+.5f)/rays,a=r*2.39996323f+p,q=sqrtf(1-z*z);float d[3]={q*cosf(a),q*sinf(a),z},x[3]={P[p*3],P[p*3+1],P[p*3+2]};
  for(int i=0;i<900;i++){float u=(x[0]-o[0])/s,v=(x[1]-o[1])/s,t=(x[2]-o[2])/s;int I=u,J=v,K=t;if(u<0||v<0||t<0||I>=nx-1||J>=ny-1)break;if(K>=nz-1){if(d[2]>=0)break;x[0]+=d[0]*4;x[1]+=d[1]*4;x[2]+=d[2]*4;continue;}
   float e=A[((size_t)K*ny+J)*nx+I];if(e<0){int a=std::min(w-1,std::max(0,(int)(x[0]-mx))),b=std::min(h-1,std::max(0,(int)(x[1]-my)));float g=G[b*w+a],f=FS[b*w+a];int c=std::min(cy-1,std::max(0,(int)((x[1]-my)/cs)))*cx+std::min(cx-1,std::max(0,(int)((x[0]-mx)/cs)));
     if(fabsf(x[2]-f)<5)out[c]|=4;if(fabsf(x[2]-g)<5)out[c]|=2;if(!(fabsf(x[2]-f)<1.5||(fabsf(x[2]-g)<1.5)))out[c]|=1;else out[c]|=8;break;}
   float st=std::max(1.4f,std::min(e*.7f,10.f));for(int k=0;k<3;k++)x[k]+=d[k]*st;}}}}
