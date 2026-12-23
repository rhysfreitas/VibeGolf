import OpenEXR,numpy as np,cv2,sys,json
from scipy.ndimage import map_coordinates,gaussian_filter
def layers(p):
    ch={k:v.pixels for q in OpenEXR.File(p+'.exr').parts for k,v in q.channels.items()};c=[v for k,v in ch.items() if 'Combined' in k]
    c=c[0][...,:3] if len(c)==1 else np.dstack([[v for k,v in ch.items() if k.endswith('Combined.'+q)][0] for q in 'RGB']);z=[v for k,v in ch.items() if 'Depth' in k][0];z=z if z.ndim==2 else z[...,0];return c.astype(np.float32),np.minimum(z.astype(np.float32),2.5e4)
class Cam: # the game's camera: world points <-> pixels, blender axes (x, d, y)
    def __init__(s,C,W,H):
        m=np.array(C['m']).reshape(4,4).T;A=np.array([[1,0,0],[0,0,-1],[0,1,0]])@m[:3,:3];s.R=A;s.o=np.array([m[0,3],-m[2,3],m[1,3]]);s.t=np.tan(np.radians(C['fov']/2));s.W,s.H=W,H
    def rays(s):
        v=(1-(np.arange(s.H)+.5)/s.H*2)*s.t;u=((np.arange(s.W)+.5)/s.W*2-1)*s.t*s.W/s.H;U,V=np.meshgrid(u,v);return U[...,None]*s.R[:,0]+V[...,None]*s.R[:,1]-s.R[:,2] # per unit depth
    def px(s,p):q=(np.asarray(p,float)-s.o)@s.R;D=-q[...,2];return (q[...,0]/D/s.t/(s.W/s.H)+1)/2*s.W,(1-q[...,1]/D/s.t)/2*s.H,D
def haze(c,z,ray,o,L,col,top,k=1,start=60,base=0):
    dY=ray[...,2]*z;dy=np.where(np.abs(dY)<.5,.5,dY);h0=o[2]-base;dens=np.exp(-h0/top)*(1-np.exp(-dy/top))*top/dy;a=1-np.exp(-np.maximum(z-start,0)/L*np.clip(dens,0,3));a=(a*k)[...,None];return c*(1-a)+np.array(col,np.float32)*a
def aces(x):x=np.maximum(x,0);y=np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1);return np.where(y<.0031,12.92*y,1.055*y**(1/2.4)-.055)
def finish(c,ex,sat=1.05,con=1.0,glow=.06):
    b=cv2.GaussianBlur(np.minimum(c,8),(0,0),c.shape[1]/90);c=c*(1-glow)+b*glow;y=aces(c*ex);g=y.mean(2,keepdims=True);y=np.clip(g+(y-g)*sat,0,1);y=np.clip((y-.5)*con+.5,0,1);return (y[...,::-1]*255).astype(np.uint8)
def puffs(c,z,cam,P,sun,lit,shade,seed=3): # soft lit smoke and dust: P = [(x,d,y,r,alpha,tint)]
    rg=np.random.default_rng(seed);H,W=z.shape;NZ=sum(gaussian_filter(rg.standard_normal((512,512)).astype(np.float32),s,mode='wrap')*a*s for s,a in((28,3.2),(12,2.1),(5,1.1)));sx_,sy_=(np.array(sun)@cam.R)[:2]
    for px,pd,py,rr,al,tn in sorted(P,key=lambda q:-np.hypot(q[0]-cam.o[0],q[1]-cam.o[1])):
        sx,sy,D=cam.px((px,pd,py));
        if D<2:continue
        Rr=rr/D/cam.t/2*H*1.4;x0,x1,y0,y1=[int(v) for v in(max(0,sx-Rr),min(W,sx+Rr+1),max(0,sy-Rr),min(H,sy+Rr+1))]
        if x1<=x0 or y1<=y0 or Rr<1:continue
        gy,gx=np.mgrid[y0:y1,x0:x1].astype(np.float32);nx,ny=(gx-sx)/Rr,(sy-gy)/Rr;q=rg.uniform(0,512,2);k=110/Rr;nn=map_coordinates(NZ,[(gy*k+q[0]),(gx*k+q[1])],order=1,mode='grid-wrap');rd=np.hypot(nx,ny)+.17*nn;a=np.clip(1-rd,0,1);a=(a*a*(3-2*a))**.8*al*np.clip((z[y0:y1,x0:x1]-(D-rr))/(rr*1.3),0,1)
        l=np.clip(.5+.55*(nx*sx_+ny*sy_)+.16*nn,0,1.2)[...,None];c[y0:y1,x0:x1]=c[y0:y1,x0:x1]*(1-a[...,None])+(np.array(shade)*(1-l)+np.array(lit)*l)*np.array(tn)*a[...,None]
    return c
