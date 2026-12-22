#include <stdio.h>
#include <stdlib.h>
#include <math.h>
int main(int c,char**v){int ox=atoi(v[1]),oy=atoi(v[2]),oz=45;float X0=-60,Y0=-42;unsigned char*o=malloc((long)ox*oy*oz);FILE*f=fopen("data/occ.u8","rb");if(!fread(o,1,(long)ox*oy*oz,f))return 1;fclose(f);
 f=fopen(v[3],"rb");fseek(f,0,2);int n=ftell(f)/24;rewind(f);float*p=malloc(24L*n);if(!fread(p,24,n,f))return 1;fclose(f);unsigned char*r=malloc(2*n);float ry[48][3];for(int i=0;i<48;i++){float z=sqrtf((i+.5f)/48),q=sqrtf(1-z*z),a=i*2.39996f;ry[i][0]=q*cosf(a);ry[i][1]=q*sinf(a);ry[i][2]=z;}
#define OC(x,y,z) ({int i=((x)-X0)/4,j=((y)-Y0)/4,k=((z)+8)/4;(i>=0&&j>=0&&k>=0&&i<ox&&j<oy&&k<oz)?o[((long)k*oy+j)*ox+i]:0;})
 for(int i=0;i<n;i++){float*q=p+6*i;float s=0;for(int a=0;a<48;a++){int h=0;for(float t=7;t<150;t+=t<30?4:9){float z=q[2]+2.2f+ry[a][2]*t;if(z>172)break;if(OC(q[0]+ry[a][0]*t,q[1]+ry[a][1]*t,z)){h=1;break;}}s+=!h;}r[2*i]=255*fminf(1,fmaxf(.05f,s/48*1.04f));
  int h=0;for(float t=6;t<260;t+=4)if(OC(q[0]+.47f*t,q[1]-.52f*t,q[2]+2.2f+.713f*t)){h=1;break;}r[2*i+1]=h?0:255;}
 f=fopen(v[4],"wb");fwrite(r,2,n,f);fclose(f);return 0;}
