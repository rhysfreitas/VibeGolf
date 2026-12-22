// a fountain jet from thrown droplets: 16 looping frames, 192x768 each. brightness = light caught by the water
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
static unsigned s=77;static float R(){s=s*1664525u+1013904223u;return(s>>8)/16777216.f;}static float G(){return sqrtf(-2*logf(R()+1e-6f))*cosf(6.2832f*R());}
#define W 192
#define H 768
#define F 16
static float im[F][H][W];
int main(int c,char**v){ // units: jet height 1 (v0^2/2g=1), g=1 -> up time sqrt2; loop period P
  float g=1,P=.62f;int N=520000;static float cp[900],cv[900],ce[900],cm[900],cw[900];for(int i=0;i<900;i++){cp[i]=R();cv[i]=.0085f*G();ce[i]=.90f+.10f*sqrtf(R());cm[i]=powf(R(),2.2f)*2.4f+.12f;cw[i]=.25f+1.1f*R();}
  for(int k=0;k<N;k++){int cl=(int)(R()*900);float core=R();int spray=core>.55f;float ph=cp[cl]+.012f*G()*cw[cl],born=ph*P,e=ce[cl]-.05f*R()*R()-(spray?.22f*R()*R():0),vy=sqrtf(2*g*fmaxf(e,.1f)),vx=cv[cl]*(spray?2.6f:1)+(spray?.019f:.0032f)*G(),x0=.0055f*G(),dr=R(),m=cm[cl]*(spray?.42f:1),sz=.6f+1.4f*R()*R();
    for(int f=0;f<F;f++){for(int l=0;l<6;l++){float t=f*P/F-born+l*P;if(t<0||t>2.6f)continue;float y=vy*t-.5f*g*t*t;if(y<0||y>1.06f)continue;float tp=vy/g;float x=x0+vx*t+(t>tp?(vx*1.6f*dr+.020f*G())*(t-tp):0)+.004f*sinf(y*30+k%13)*y;float a=m*(t>tp?.80f*expf(-(t-tp)*.55f):1);float px=(x/.25f+.5f)*W,py=(1-y/1.08f)*H-4;float sp=fabsf(vy-g*t)*.010f*H+1;int ns=1+sp/2;for(int q=0;q<ns;q++){int X=px,Y=py+q*2;if(X>1&&X<W-2&&Y>=1&&Y<H-1){float u=px-X,w=a/ns*sz;im[f][Y][X]+=w*(1-u);im[f][Y][X+1]+=w*u;}}}}}
  FILE*o=fopen(c>1?v[1]:"out/jet.bin","wb");fwrite(im,4,F*H*W,o);fclose(o);}
