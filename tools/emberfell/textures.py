# python3 textures.py : the pictures the drawing uses, to assets/emberfell/*.webp. The rock, ground, turf and tuft scans are Poly Haven's
# (CC0), copied from tex/ when it is there; the sky, the smoke and the lava's crust are made here.
import numpy as np,cv2,os,math
from land_lib import fbm,ss
import sky as SKY
AS='../../assets/emberfell/';F=np.float32;W=lambda n,a,q=84:cv2.imwrite(AS+n,a,[cv2.IMWRITE_WEBP_QUALITY,q])
for n in('cliff_d','ground_d','turf_d','tuft'):
    if os.path.exists(f'tex/{n}.png'):
        a=cv2.imread(f'tex/{n}.png',-1);W(n+'.webp',cv2.resize(a,(1024,1024),interpolation=cv2.INTER_AREA) if n!='tuft' and a.shape[0]>1024 else a,78)
# the sky, from straight up to a little under the horizon
SKY.sky(math.radians(17),math.radians(197),'out/sky.hdr',4096);a=cv2.imread('out/sky.hdr',-1)[...,::-1].astype(F);h,w=a.shape[:2];lat=np.linspace(math.pi/2,-.14,960);u=np.linspace(0,1,2560,endpoint=False);ang=u*2*math.pi   # u: from east, the way the sun turns
mx=((-ang/(2*math.pi)+.5)%1)*w-.5;my=(.5-lat/math.pi)*h-.5;X,Y=np.meshgrid(mx.astype(F),my.astype(F));s=cv2.remap(np.concatenate([a,a[:,:2]],1),np.clip(X,0,w),Y,cv2.INTER_LINEAR);s=np.clip(s/2.4,0,1)**(1/2.2)*255+np.random.RandomState(1).uniform(-.5,.5,s.shape);W('sky.webp',np.clip(np.round(s),0,255).astype(np.uint8)[...,::-1],90)
# smoke
if not os.path.exists('tex/plume.png'): import plume
for n,sz in(('plume',(720,512)),('steam',(512,340)),('wisp',(256,460))):
    a=cv2.imread(f'tex/{n}.png',-1).astype(F)/65535;a=cv2.resize(a,sz,interpolation=cv2.INTER_AREA);a[...,:3]=np.clip(a[...,:3],0,1)**(1/2.2);W(n+'.webp',np.round(a*255).astype(np.uint8),80)
# the crust on the lava, 64 m a repeat: red how near a crack between plates, green the fine cracks, blue where it is open
N=1024;y,x=np.mgrid[0:N,0:N].astype(F)/N
def pn(u,v,f,o,seed):   # noise that repeats
    r=0;am=0;a=1
    for i in range(o):
        n=f*2**i;t=np.random.RandomState(seed+i).rand(n,n).astype(F);g=np.pad(t,((0,4),(0,4)),'wrap');m=cv2.remap(g,(u%1)*n+0,(v%1)*n+0,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT);r=r+m*a;am+=a;a*=.5
    return r/am
wx=pn(x,y,7,4,1)-.5;wy=pn(x,y,7,4,30)-.5
def seam(n,jit,warp,seed):
    P=np.random.RandomState(seed).rand(n,n,2);u=((x+wx*warp)%1)*n;v=((y+wy*warp)%1)*n;i=np.floor(u).astype(int);j=np.floor(v).astype(int);d1=np.full(u.shape,9.,F);d2=d1.copy()
    for a in range(-2,3):
        for b in range(-2,3):
            q=P[(j+b)%n,(i+a)%n];d=np.hypot(i+a+.5+(q[...,0]-.5)*jit-u,j+b+.5+(q[...,1]-.5)*jit-v);m=d<d1;d2=np.where(m,d1,np.minimum(d2,d));d1=np.where(m,d,d1)
    return (d2-d1)/n*64
A=seam(7,1.,.10,5);B=seam(21,1.,.05,8);big=pn(x,y,3,4,60);C=np.dstack([np.exp(-A/.55),np.exp(-B/.22),ss(.25,.8,big)]);W('crust.webp',np.round(np.clip(C,0,1)*255).astype(np.uint8)[...,::-1],88)
print({n:os.path.getsize(AS+n)//1000 for n in sorted(os.listdir(AS)) if n.endswith('.webp')})
