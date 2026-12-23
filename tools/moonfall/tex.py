# The pictures: the broken moon (from sky.py's data/moon.npy), the crystal inside it, its crust, and the ground's grain.
# python3 tex.py  ->  assets/moonfall/{moon,crystal,crust,grain}.webp
import os
import numpy as np,cv2
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
AS='../../assets/moonfall/'; g=np.random.default_rng(5); N=1024; S=lambda t:(lambda u:u*u*(3-2*u))(np.clip(t,0,1))
def noise(f,o=5,gain=.55,seed=0):      # tiles
    r=np.random.default_rng(seed); q=np.fft.fftfreq(N)*N; k=np.hypot(*np.meshgrid(q,q)); s=np.zeros((N,N)); a=1
    for i in range(o): w=np.exp(-((k-f*2**i)/(f*2**i*.45))**2); n=np.fft.ifft2(np.fft.fft2(r.normal(size=(N,N)))*w).real; s+=a*n/n.std(); a*=gain
    return s/np.sqrt(sum(gain**(2*i) for i in range(o)))
def nrm(h,k): gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; l=1/np.sqrt(1+gx*gx+gy*gy); return -gx*l*.5+.5,-gy*l*.5+.5
def save(n,*c,q=90): cv2.imwrite(AS+n,(np.clip(np.dstack(c)[...,::-1],0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
yy,xx=np.mgrid[0:N,0:N]/N
# crystal: long broken facets, each tilted its own way and as bright as it is thin; veins of light where it cracked
wx,wy=xx+.012*noise(3,4,seed=1),yy+.008*noise(3,4,seed=2)
def facets(nu,nv,seed):      # nu cells along, nv across
    r=np.random.default_rng(seed); n=nu*nv; p=np.c_[(np.arange(n)%nu+r.uniform(0,1,n))/nu,(np.arange(n)//nu+r.uniform(0,1,n))/nv]; sc=np.array([nu,nv]); P=p*sc; q=np.c_[(wx%1).ravel(),(wy%1).ravel()]*sc; t=cKDTree(P,boxsize=sc); d,i=t.query(q%sc); e=(q-P[i]+sc/2)%sc-sc/2; tl=r.uniform(-1,1,(n,2)); return (e*tl[i]).sum(1).reshape(N,N),r.random(n)[i].reshape(N,N)
h1,c1=facets(5,16,3);h2,c2=facets(13,40,4); v=np.abs(noise(5,6,.6,seed=7)); vein=np.exp(-(v/.035)**2)*S((noise(2,3,seed=9)+.3)/.8)
st=.42*c1**2.2+.26*c2**2; nx,ny=nrm(h1*1.6*.10+h2*.7*.055,26.)
save('crystal.webp',nx,ny,np.clip(st*1.2+0*vein,0,1)); save('vein.webp',np.clip(vein,0,1),S((noise(2,4,seed=12)*.5+.5)),np.clip(.5+.22*noise(24,3,seed=13),0,1),q=84)
# crust: pits in pits
h=.35*noise(8,6,.6,seed=21); al=.52+.10*noise(6,5,.6,seed=22)
def pits(n,r0,r1,dep):
    global h,al
    for _ in range(n):
        x,y=g.uniform(0,1,2); r=np.exp(g.uniform(np.log(r0),np.log(r1))); d=np.hypot((xx-x+.5)%1-.5,(yy-y+.5)%1-.5)/r; h=h+dep*r*90*(np.where(d<1,(d*d-1),0)+.45*np.exp(-((d-1.05)/.2)**2)); al=al-.13*(1-S((d-.6)/.35))*(d<1)+.05*np.exp(-((d-1.1)/.25)**2)
pits(9,.06,.12,1.);pits(70,.018,.05,1.);pits(420,.006,.016,1.)
nx,ny=nrm(gaussian_filter(h,.7,mode='wrap'),.42); save('crust.webp',nx,ny,al)
# grain: r heather and grass clumps, g fine turf, b broken rock
cl=.5+.2*noise(28,4,.7,seed=31); tf=.5+.2*noise(90,3,.8,seed=32); rk=.5+.2*noise(9,6,.72,seed=33)-.25*np.exp(-(np.abs(noise(7,5,.6,seed=34))/.06)**2); save('grain.webp',cl,tf,rk,q=86)
m=np.load('data/moon.npy').astype(float); a=np.clip(m[...,3:],0,1); c=np.where(a>1e-3,m[...,:3]/np.maximum(a,1e-3),0); print('moon',m.shape,np.percentile(c[a[...,0]>.5],[1,50,99,100],0).round(2).tolist())
c=np.clip(c/2.4,0,1)**(1/2.2); from scipy.ndimage import distance_transform_edt as edt
i=edt(a[...,0]<.5,return_distances=False,return_indices=True); c=np.where(a>.5,c,c[tuple(i)]); cv2.imwrite(AS+'moon.webp',(np.dstack([c[...,::-1],a])*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
for f in('moon','crystal','vein','crust','grain'): print(f,os.path.getsize(AS+f+'.webp')//1000,'KB')
