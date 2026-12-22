exec(open('land.py').read())
import time;t0=time.time()
L=ctypes.CDLL('./cave.so');fp=np.ctypeslib.ndpointer(np.float32,flags='C');ip=np.ctypeslib.ndpointer(np.int32,flags='C');cf=ctypes.c_float;ci=ctypes.c_int
VS=2.;VX0,VY0,VZ0=-100.,20.,-14.;NX,NY,NZ=970,558,104
rm=np.array([p for r in ROOMS for p in r['P']],np.float32);off=np.r_[0,np.cumsum([len(r['P']) for r in ROOMS])].astype(np.int32);rp=np.array([r['p'] for r in ROOMS],np.float32)
SUN=np.array([-.30,-.36,.883]);SUN/=np.linalg.norm(SUN);lx,ly=SUN[0]/SUN[2],SUN[1]/SUN[2]
E=lambda *a:list(a)+[0]*(10-len(a))
EX=np.array([E(0,820,555,20,305,190,106,2.6),E(1,466,848,99,50),
 E(2,830,619,100,50,0,.05,lx*.7,ly*.7),E(2,706,466,100,21,0,.05,lx,ly),E(2,450,829,127,10,0,.02,lx,ly),
 E(3,982,808,72,1150,893,13),
 E(2,1338,730,34,66,0,.10,0,0),E(2,1342,524,34,56,0,.09,0,0),E(2,1650,245,2,82,0,.12,0,0)],np.float32)
A=np.empty((NZ,NY,NX),np.float32)
L.field.argtypes=[fp,ci,ci,ci]+[cf]*4+[fp]*8+[ci,ci,cf,cf,fp,ip,fp,ci,fp,ci]
c=lambda a:np.ascontiguousarray(a,np.float32);TF=c(np.minimum(turfB,turfC))
L.field(A,NX,NY,NZ,VX0,VY0,VZ0,VS,c(FB),c(FC),c(FD),c(FS),c(DB),c(dCh),c(SWm),TF,GX.shape[1],GX.shape[0],X0,Y0,rm.copy(),off,rp,len(ROOMS),EX.copy(),len(EX));print('field',time.time()-t0)
def vat(x,y,z,o=1): return map_coordinates(A,[(np.asarray(z)-VZ0)/VS,(np.asarray(y)-VY0)/VS,(np.asarray(x)-VX0)/VS],order=o,mode='nearest')
# the fin with the eye, before the last green
kk=int((68-VZ0)/VS);keep=A[kk:].copy();L.fin.argtypes=[fp,ci,ci,ci]+[cf]*4+[fp];L.fin(A,NX,NY,NZ,VX0,VY0,VZ0,VS,np.array([1464,268,1489,139,6.5,1479,171,33,23,22],np.float32));A[kk:]=keep;del keep
# the two rim tees of the 7th stand on ledges of stone out over the hole
for h in H:
    if h['n']!=7: continue
    zz_,yy_,xx_=np.meshgrid(np.arange(NZ)*VS+VZ0,np.arange(NY)*VS+VY0,np.arange(NX)*VS+VX0,indexing='ij',sparse=True)
    for t,b in list(zip(h['tees'],h['tb']))[:2]:
        j0,j1,i0,i1=int((t[1]-24-VY0)/VS),int((t[1]+24-VY0)/VS),int((t[0]-24-VX0)/VS),int((t[0]+24-VX0)/VS);x=xx_[:,:,i0:i1];y=yy_[:,j0:j1];c,s_=np.cos(b),np.sin(b);u=(x-t[0])*c+(y-t[1])*s_+2.3;v=-(x-t[0])*s_+(y-t[1])*c;f=samp(FS,np.broadcast_to(x,(1,j1-j0,i1-i0))[0],np.broadcast_to(y,(1,j1-j0,i1-i0))[0])[None]
        d=np.maximum(np.maximum(np.maximum(-u-7.,u-5.7),np.abs(v)-6.),np.maximum(zz_-f+.25,(f-11-.9*np.clip(-u,-6,6))-zz_));A[:,j0:j1,i0:i1]=np.minimum(A[:,j0:j1,i0:i1],d.astype(np.float32))
# stone that dripped: stalactites, stalagmites, columns
r2=np.random.RandomState(11);C=[];zz=np.arange(NZ)*VS+VZ0
lin=np.concatenate([np.array(a)+(np.array(b)-np.array(a))*np.linspace(0,1,40)[:,None] for h in H if h['lev']!='S' for a,b in zip(h['line'][:-1],h['line'][1:])]+[np.array(a)+(np.array(b)-np.array(a))*np.linspace(0,1,40)[:,None] for h in H if h['lev']!='S' and h['bold'] for a,b in zip(h['bold'][:-1],h['bold'][1:])])
from scipy.spatial import cKDTree;KT=cKDTree(lin);KC=cKDTree(np.concatenate([np.array(a)+(np.array(b)-np.array(a))*np.linspace(0,1,60)[:,None] for a,b in CLR]))
def ceil(x,y):
    i=int(round((x-VX0)/VS));j=int(round((y-VY0)/VS));k0=int((float(samp(G,x,y))+4-VZ0)/VS);col=A[k0:,j,i]
    if col[0]<0: return None
    k=np.argmax(col<0);return None if col[k]>=0 else (k0+k)*VS+VZ0
cnt=dict(tite=0,mite=0,col=0)
for x,y in np.c_[r2.uniform(200,1620,9000),r2.uniform(60,1040,9000)]:
    zc=ceil(x,y)
    if zc is None: continue
    g=float(samp(G,x,y));t=float(samp(TF,x,y));d=KT.query([x,y])[0];hh=zc-g;w=float(vat([x],[y],[g+8])[0])
    if hh<12: continue
    geo=np.hypot(x-466,y-848)<56
    if geo: continue
    if t>16 and d>46 and KC.query([x,y])[0]>34 and w>1 and w<16 and hh>22 and r2.rand()<.085 and not(1200<x and samp(LK,x,y)<-22 and r2.rand()<.5): C.append([x,y,g-3,zc+5,r2.uniform(4.5,9.5),2.]);cnt['col']+=1;continue
    if r2.rand()<.45:
        mx=max(0,hh-(84 if d<34 and 540<x<800 and y<640 else 52 if d<30 else 26));l=min(mx,r2.uniform(4,15)+(r2.rand()**4)*34)
        if l>4: C.append([x,y,zc+4,zc-l,1.5+l*.135,0]);cnt['tite']+=1
    if t>9 and w>.5 and r2.rand()<.32*ss(34,12,w)*(d>26) and float(samp(WAT,x,y))<g+.3: l=r2.uniform(3,8)+r2.rand()**4*18;l=min(l,(t-6)*.9+3);C.append([x,y,g-1.5,g+l,1.4+l*.15,0]);cnt['mite']+=1
print(cnt,time.time()-t0)
C=np.array(C,np.float32);L.cones.argtypes=[fp,ci,ci,ci]+[cf]*4+[fp,ci];L.cones(A,NX,NY,NZ,VX0,VY0,VZ0,VS,C,len(C))
np.save('data/A.npy',A);np.savez('data/land.npz',G=G,FS=FS,FB=FB,FC=FC,WAT=WAT,TF=TF,LK=LK,BEACH=BEACH,turfS=turfS,**{f'{k}{q}':LV[k][q] for k in LV for q in LV[k]});json.dump(H,open('data/holes2.json','w'));print('done',time.time()-t0)
