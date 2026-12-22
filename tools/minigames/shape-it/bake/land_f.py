# The Fountains, land first: a gorge cut in pale limestone in stages, a lake pooled at its head. metres, x right, f downrange, y up
from paths import OUT
import numpy as np
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf, zoom, map_coordinates
from skimage.measure import marching_cubes
V=1.5; X0,X1,F0,F1,Y0,Y1=-270,270,-36,720,-9,176
xs=np.arange(X0,X1,V);fs=np.arange(F0,F1,V);ys=np.arange(Y0,Y1,V)
rng=np.random.default_rng(7)
def n2(scale,seed,oct=3):
    r=np.random.default_rng(seed);o=0;a=1;t=0
    for k in range(oct):
        s=scale/2**k;sh=(int((X1-X0)/s)+4,int((F1-F0)/s)+4);g=r.standard_normal(sh)
        c=np.meshgrid((xs-X0)/s+1,(fs-F0)/s+1,indexing='ij');o=o+a*map_coordinates(g,c,order=3,mode='nearest');t+=a*a;a*=.5
    return (o/np.sqrt(t)).astype(np.float32)
XX,FF=np.meshgrid(xs,fs,indexing='ij')
Lf=[(-40,-31),(5,-31),(40,-41),(80,-57),(118,-54),(145,-74),(200,-122),(260,-150),(330,-152),(400,-140),(450,-118),(470,-95)]
Rf=[(-40,31),(5,31),(40,47),(85,60),(130,80),(160,84),(190,112),(250,150),(330,156),(400,142),(450,118),(470,95)]
xl=np.interp(fs,*zip(*Lf));xr=np.interp(fs,*zip(*Rf));xl=gf(xl,5);xr=gf(xr,5)
wx=XX+4.5*n2(38,1);wf=FF+4*n2(45,2)
near=np.clip((FF-25)/40,0,1)  # keep the wander off the terrace
wx=XX+(wx-XX)*near
lake=(wx>np.interp(wf,fs,xl))&(wx<np.interp(wf,fs,xr))&(wf<472)&(FF>4)
lake|=(np.abs(XX)<30.5)&(FF<=6)            # the terrace's own notch
s=(edt(~lake)-edt(lake)).astype(np.float32)*V
s=gf(s,.8)
flute=np.abs(n2(22,3,2));flute=1-np.clip(flute/.9,0,1)      # sharp gullies
big=n2(70,4,2)
s2=s-4.5*flute**2*np.clip(s/6,0,1)+3.0*big*np.clip(s/10,0,1)
wid=np.clip(1+.55*n2(90,5,2),.35,2.0)      # how wide the benches are, place to place
far=np.clip((FF-150)/220,0,1)
cap=np.where(XX<0,54,40)+far*np.where(XX<0,92,100)+9*n2(60,6,3)+22*far*n2(110,8,2)
pad=np.clip((150-np.abs(XX))/18,0,1)*np.clip((FF-420)/30,0,1)*92   # room for the hotel at the lake's head
yw=2.2*n2(120,9,2)
beds=[];y=-20
while y<200: h=rng.uniform(2.2,6.5);beds.append((y,y+h,rng.uniform(-1.5,1.4)));y+=h
bed_y=np.arange(-20,200,.25);bed_o=np.zeros_like(bed_y)
for a,b,o in beds: bed_o[(bed_y>=a)&(bed_y<b)]=o
bed_o=gf(bed_o,1.0)
Sy=np.array([-20,2.2,2.8,18,18.8,46,47,92,93,150,176]);
Sb=np.array([0,0,1,1,2,2,3,3,4,4,4.])       # benches passed
Sc=np.array([-2,0,0,2.5,2.5,8,8,17,17,28,30.]) # batter
Bw=np.array([0,7,30,66,112.])
from scipy.spatial import cKDTree
# joints: each bed breaks into blocks 5 to 11 m across that stand a little proud or back
def cells(sz,seed):
    g=np.random.default_rng(seed);m=int((X1-X0)*(F1-F0)/sz**2);P=np.c_[g.uniform(X0,X1,m),g.uniform(F0,F1,m)];return cKDTree(P).query(np.c_[XX.ravel(),FF.ravel()])[1].reshape(XX.shape),m
CI=[cells(7,31),cells(10,32),cells(6,33)];bt=[np.random.default_rng(40+i).uniform(-1.5,1.5,(len(beds),c[1])).astype(np.float32) for i,c in enumerate(CI)]
edges=np.array([b[0] for b in beds])
field=np.empty((len(xs),len(fs),len(ys)),np.float32)
rr=np.random.default_rng(3).standard_normal((60,80,30)).astype(np.float32)
n3=zoom(rr,(len(xs)/60,len(fs)/80,len(ys)/30),order=1)[:len(xs),:len(fs),:len(ys)]
for k,yy in enumerate(ys):
    yl=yy-yw
    S=np.interp(yl,Sy,Sc)+np.interp(np.interp(yl,Sy,Sb),[0,1,2,3,4],Bw)*wid
    S=S+pad*np.clip((yl-13)/1.5,0,1)
    d=s2-S+np.interp(yl,bed_y,bed_o)+.9*n3[:,:,k]
    bi=np.clip(np.searchsorted(edges,yl)-1,0,len(beds)-1);q=k%1;wh=bi%3;off=np.zeros_like(d)
    for w_ in range(3): off=np.where(wh==w_,bt[w_][bi,CI[w_][0]],off)
    d=d+off*near
    d=np.minimum(d,(cap-yy)*.9)
    field[:,:,k]=d
field[(np.abs(XX)<30.5)&(FF<6)]=-5
top=np.full(XX.shape,-9.,np.float32)
for k,yy in enumerate(ys): top[field[:,:,k]>0]=yy
np.savez_compressed(OUT+'land_f.npz',top=top,xs=xs,fs=fs,s=s,lake=lake)
v,fc,_,_=marching_cubes(np.pad(field,1,constant_values=-3),0.0)
v=(v-1)*V+np.array([X0,F0,Y0]);v=v.astype(np.float32)
keep=~((v[fc][:,:,1].max(1)>F1-3)|(np.abs(v[fc][:,:,0]).max(1)>X1-3)|(v[fc][:,:,1].min(1)<F0+3)|(v[fc][:,:,2].min(1)<Y0+2));fc=fc[keep]
np.savez(OUT+'rock_f.npz',v=v,f=fc.astype(np.int32));print(v.shape,fc.shape,top.max())
