// which points of the rock can be seen from a hole. vis ox oy eyes.f32 pts.f32(x y z nx ny nz) out.u8
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
static float*rd(const char*p,int*n){FILE*f=fopen(p,"rb");fseek(f,0,2);long s=ftell(f);rewind(f);float*a=malloc(s);if(!fread(a,1,s,f))exit(1);fclose(f);*n=s/4;return a;}
int main(int c,char**v){int ox=atoi(v[1]),oy=atoi(v[2]),oz=94,ne,np;float X0=30,Y0=110;long S=(long)ox*oy*oz;unsigned char*o=malloc(S);FILE*f=fopen("data/occ.u8","rb");if(!fread(o,1,S,f))return 1;fclose(f);
 float*E=rd(v[3],&ne),*P=rd(v[4],&np);ne/=3;np/=6;unsigned char*r=calloc(np,1);
 for(int i=0;i<np;i++){float*p=P+6*i;for(int e=0;e<ne;e++){float dx=E[3*e]-p[0],dy=E[3*e+1]-p[1],dz=E[3*e+2]-p[2],l=sqrtf(dx*dx+dy*dy+dz*dz);dx/=l;dy/=l;dz/=l;if(dx*p[3]+dy*p[4]+dz*p[5]<-.12f)continue;
   float a=p[0]+p[3]*2.5f,b=p[1]+p[4]*2.5f,z=p[2]+p[5]*2.5f;int h=0;for(float t=5;t<l-6;t+=3.6f){int x=(a+dx*t-X0)*.25f,y=(b+dy*t-Y0)*.25f,k=(z+dz*t+170)*.25f;if(k>=oz&&dz>=0)break;if(x>=0&&y>=0&&k>=0&&x<ox&&y<oy&&k<oz&&o[((long)k*oy+y)*ox+x]){h=1;break;}}
   if(!h){r[i]=1;break;}}}
 f=fopen(v[5],"wb");fwrite(r,1,np,f);fclose(f);return 0;}
