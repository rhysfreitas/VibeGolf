# The Launch Bay's place: an asteroid split by an impact; the yard stands in the crack
from paths import OUT
import numpy as np
from scipy.ndimage import gaussian_filter as gf,map_coordinates,zoom
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
V=2.0;X0,X1,F0,F1,Y0,Y1=-230,230,40,620,-120,150
xs=np.arange(X0,X1,V);fs=np.arange(F0,F1,V);ys=np.arange(Y0,Y1,V)
def n2(scale,seed,A,B,a0,b0,oct=4):
    r=np.random.default_rng(seed);o=0;a=1;t=0
    for k in range(oct):
        s=scale/2**k;g=r.standard_normal((int(np.ptp(A)/s)+5,int(np.ptp(B)/s)+5));o=o+a*map_coordinates(g,((A-a0)/s+1,(B-b0)/s+1),order=3,mode='nearest');t+=a*a;a*=.52
    return (o/np.sqrt(t)).astype(np.float32)
YY,FF=np.meshgrid(ys,fs,indexing='ij') # each wall is a sheet x(f,y), then blocks break off it
F=np.empty((len(xs),len(fs),len(ys)),np.float32)
P=np.random.default_rng(5);pts=np.c_[P.uniform(X0,X1,5200),P.uniform(F0,F1,5200),P.uniform(Y0,Y1,5200)*1.35];off=P.uniform(-6.5,6.5,5200).astype(np.float32);T1=cKDTree(pts)
pts2=np.c_[P.uniform(X0,X1,38000),P.uniform(F0,F1,38000),P.uniform(Y0,Y1,38000)*1.2];off2=P.uniform(-2.2,2.2,38000).astype(np.float32);T2=cKDTree(pts2)
wander=16*np.sin(fs/118+.6)*np.clip((fs-150)/200,0,1)
def wall(side):
    w=np.interp(fs,[40,90,160,240,330,430,620],[50,54,60,64,84,112,190] if side<0 else [50,56,58,72,80,104,185])
    lean=np.where(YY>0,YY*(.10 if side<0 else .34),-YY*.05) # left leans in over the lane a little, right lies back
    st=side*wander[None,:]*.6+w[None,:]+lean+9*n2(70,20+side,YY,FF,Y0,F0)+3*n2(18,30+side,YY,FF,Y0,F0)
    # two shelves the yard was built on
    for y0,d in((14,13),(52,17)):st=st+d*1/(1+np.exp(-(YY-y0)/1.0))
    top=(100 if side<0 else 46)+22*n2(120,40+side,FF[:1],FF[:1]*0,F0,0)[0]-np.clip((fs-330)/260,0,1)*70
    return st,top
WL,WR=wall(-1),wall(1)
for i,x in enumerate(xs):
    st,top=WL if x<0 else WR;q=np.c_[np.full(YY.size,x),FF.ravel(),YY.ravel()*1.0]
    a=off[T1.query(q*[1,1,1.35],workers=2)[1]].reshape(YY.shape);b=off2[T2.query(q*[1,1,1.2],workers=2)[1]].reshape(YY.shape)
    d=abs(x)-st+a+b;d=np.minimum(d,(top[None,:]-YY+a*1.2)*.8);F[i]=d.T
F=gf(F,.55)
v,f,_,_=marching_cubes(np.pad(F,1,constant_values=-4),0.);v=((v-1)*V+[X0,F0,Y0]).astype(np.float32);t=v[f]
keep=~((np.abs(t[:,:,0]).max(1)>X1-4)|(t[:,:,2].min(1)<Y0+3));f=f[keep];np.savez(OUT+'rock_b.npz',v=v,f=f.astype(np.int32));print(v.shape,f.shape)
