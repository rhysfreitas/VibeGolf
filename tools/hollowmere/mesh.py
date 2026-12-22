exec(open('vol.py').read())
from skimage.measure import marching_cubes
t0=time.time()
def gat(F,x,y): return samp(F,x,y)
GXg,GYg=np.gradient(gaussian_filter(G,1.),axis=(1,0));steep=np.hypot(GXg,GYg)>1.1;steep=cv2.dilate(steep.astype(np.uint8),np.ones((5,5),np.uint8)).astype(np.float32)
Vs=[];Ns=[];Fs=[];nv=0
for a in range(0,NX-1,194):
    sub=A[:,:,a:a+195]
    if sub.min()>0 or sub.max()<0: continue
    v,f_,n,_=marching_cubes(sub,0.);v=v[:,::-1]*VS+np.array([VX0+a*VS,VY0,VZ0]);
    e=1.6;n=np.c_[vat(v[:,0]+e,v[:,1],v[:,2])-vat(v[:,0]-e,v[:,1],v[:,2]),vat(v[:,0],v[:,1]+e,v[:,2])-vat(v[:,0],v[:,1]-e,v[:,2]),vat(v[:,0],v[:,1],v[:,2]+e)-vat(v[:,0],v[:,1],v[:,2]-e)];n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-6
    g=samp(G,v[:,0],v[:,1]);s=samp(FS,v[:,0],v[:,1]);st=samp(steep,v[:,0],v[:,1])
    hid=(n[:,2]>.7)&(((np.abs(v[:,2]-g)<1.1)&(st<.1))|(np.abs(v[:,2]-s)<.5))|(v[:,2]<VZ0+3)|(v[:,0]<VX0+3)|(v[:,0]>VX0+NX*VS-5)|(v[:,1]<VY0+3)|(v[:,1]>VY0+NY*VS-5)
    for h_ in H:
        if h_['n']==7:
            for t_,b_ in list(zip(h_['tees'],h_['tb']))[:2]: c_,s__=np.cos(b_),np.sin(b_);hid&=~((np.abs((v[:,0]-t_[0])*c_+(v[:,1]-t_[1])*s__+2.3)<10)&(np.abs(-(v[:,0]-t_[0])*s__+(v[:,1]-t_[1])*c_)<9)&(v[:,2]>70))
    keep=~hid[f_].all(1);f_=f_[keep]
    fn=np.cross(v[f_[:,1]]-v[f_[:,0]],v[f_[:,2]]-v[f_[:,0]]);bad=(fn*n[f_[:,0]]).sum(1)<0;f_[bad]=f_[bad][:,[0,2,1]]
    u,inv=np.unique(f_,return_inverse=True);Vs.append(v[u]);Ns.append(n[u]);Fs.append(inv.reshape(-1,3)+nv);nv+=len(u)
V=np.concatenate(Vs).astype(np.float32);N=np.concatenate(Ns).astype(np.float32);F=np.concatenate(Fs).astype(np.uint32);print('rock',len(V),len(F),time.time()-t0)
def sheet(H_,st,keep,dz=0):
    ax=np.arange(X0+4,X1-6,st);ay=np.arange(Y0+4,Y1-6,st);x,y=np.meshgrid(ax,ay);z=samp(H_,x,y)+dz;k=keep(x,y,z);e=.8
    q=k[:-1,:-1]&k[1:,:-1]&k[:-1,1:]&k[1:,1:];zz=np.stack([z[:-1,:-1],z[1:,:-1],z[:-1,1:],z[1:,1:]]);q&=(zz.max(0)-zz.min(0))<2.6*st
    n=np.stack([-(samp(H_,x+e,y)-samp(H_,x-e,y))/(2*e),-(samp(H_,x,y+e)-samp(H_,x,y-e))/(2*e),np.ones_like(x)],2);n/=np.linalg.norm(n,axis=2,keepdims=True)
    m=x.shape[1];i=(np.arange(x.shape[0]-1)[:,None]*m+np.arange(m-1))[q];f_=np.concatenate([np.stack([i,i+1,i+m],1),np.stack([i+1,i+m+1,i+m],1)]);u,inv=np.unique(f_,return_inverse=True)
    return np.stack([x,y,z],2).reshape(-1,3)[u].astype(np.float32),n.reshape(-1,3)[u].astype(np.float32),inv.reshape(-1,3).astype(np.uint32)
from scipy.ndimage import maximum_filter
def open_(z,up): 
    def k(x,y,z): 
        a=(vat(x,y,z+3.0)>-.6)&(vat(x,y,z-2.5)<.8);return maximum_filter(a,3)
    return k
gV,gN,gF=sheet(G,1.5,open_(0,0));print('ground',len(gV))
sV,sN,sF=sheet(FS,1.5,lambda x,y,z:(samp(turfS,x,y)<22)&(vat(x,y,z-2.5)<-.2));print('surf',len(sV))
hV,hN,hF=sheet(FS,4,lambda x,y,z:(samp(turfS,x,y)>17)&(vat(x,y,z-3)<-.2),-.12);print('hills',len(hV))
wat=np.where(WAT>-50,1.,0.);WZ=np.where(WAT>-50,WAT,0);wV,wN,wF=None,None,None
ii=edt(WAT<-50,return_distances=False,return_indices=True);WZ=WAT[ii[0],ii[1]];wm=cv2.dilate((WAT>-50).astype(np.uint8),np.ones((5,5),np.uint8)).astype(np.float32)
WI=(WAT>-50).astype(np.float32);wV,wN,wF=sheet(WZ,1.,lambda x,y,z:(samp(wm,x,y)>.4)&((samp(WI,x,y,0)>.5)|(samp(G,x,y)>z-.12))&(samp(G,x,y)<z+2.5));wN[:]=(0,0,1);dep=(wV[:,2]-samp(G,wV[:,0],wV[:,1])).astype(np.float32);print('water',len(wV))
# ---------- light ----------
ES=4.;occ=(A>0);A4=A[::2,::2,::2];E4=edt(np.maximum(A4,-1)>0).astype(np.float32)*ES
K=np.zeros(GX.shape,np.uint8);K[TF<0]=1;K[np.minimum(LV['B']['B'],LV['C']['B'])<0]=2;K[(BEACH<0)&(TF>-1)]=2;K[WAT>G]=3;K=np.ascontiguousarray(K)
LAMP=[]
lan=[(210,512),(262,590),(330,596),(372,560),(420,628),(500,606),(424,676),(478,706),(432,752),(486,780),(560,560),(600,520),(690,478),(760,540),(800,440),(860,398),(930,410),(1000,480),(1070,556),(1095,590),(1000,640),(955,712),(900,712),(886,806),(930,838),(1016,820),(1100,850),(1070,935),(1180,968),(1250,975),(1290,935),(1300,640),(1385,620),(1450,520),(1466,455),(1470,370),(1450,310),(1400,268),(1345,205),(1290,215),(1320,112),(1420,92),(1500,76),(1560,86),(1590,130)]
LJ=[]
for h in H:
    for i,(t,b) in enumerate(zip(h['tees'],h['tb'])):
        if h['lev']!='S' and not(h['n']==7 and i<2) and h['n']>1 and i<3: c,s=np.cos(b),np.sin(b);lan+=[(t[0]-1*c-8*s,t[1]-1*s+8*c)]+([(t[0]-1*c+8*s,t[1]-1*s-8*c)] if i==0 else [])
    if h['lev']!='S' and h['n']>1: g=h['green'][0];lan+=[(g[0]+19*np.cos(a),g[1]+19*np.sin(a)) for a in(.8,2.9,5.)] if h['n'] not in(2,4,9) else []
ALN=np.concatenate([np.array(a)+(np.array(b)-np.array(a))*np.linspace(0,1,80)[:,None] for h in H for P in(h['line'],h['bold'] or h['line']) for a,b in zip(P[:-1],P[1:])]);PINS=np.array([h['green'][0][:2] for h in H])
for x,y in lan:
    if np.hypot(ALN[:,0]-x,ALN[:,1]-y).min()<(5.5 if np.hypot(PINS[:,0]-x,PINS[:,1]-y).min()<24 else 7.): continue
    z=float(samp(G,x,y))
    if float(vat([x],[y],[z+4])[0])<1.: continue
    LJ.append([x,y,z]);LAMP.append([x,y,z+4.2,1.0,.66,.36,18. if x<400 else 60.])
for a in np.linspace(0,6.28,9)[:-1]: LAMP.append([466+31*np.cos(a),848+31*np.sin(a),86+9*np.sin(a*2),.62,.34,1.0,34.])
LAMP.append([466,848,113,.75,.45,1.,30.])
for x,y in [(1300,560),(1300,480),(1310,400),(1310,320),(1400,440),(1440,350),(1380,300),(1320,240),(1460,420)]: LAMP.append([x,y,48,.16,.75,.85,110.])
for h in H:   # a soft pool of light on every tee and green under the ground, from no lantern you can see
    if h['n']==1:
        for x,y in((262,561),(300,570),(340,580),(385,594),(432,606)): LAMP.append([x,y,float(samp(G,x,y))+14,1.0,.80,.56,85.])
        continue
    for i,t in enumerate(h['tees']):
        if h['lev']!='S' and not(h['n']==7): LAMP.append([t[0],t[1],h['tz'][str(i)]+9,1.0,.80,.55,34.])
    if h['lev']!='S' and h['n'] not in(4,9): g=h['green'][0];LAMP.append([g[0],g[1],float(samp(G,g[0],g[1]))+13,1.0,.84,.62,60.])
    if h['lev']=='C' and h['n']!=7:
        for P in h['fw']:
            for x,y,*_ in P[1:-1:2]: LAMP.append([x,y,float(samp(G,x,y))+15,1.0,.84,.64,42.])
LAMP=np.array(LAMP,np.float32)
di=np.array([NX,NY,NZ,E4.shape[2],E4.shape[1],E4.shape[0],GX.shape[1],GX.shape[0]],np.int32);df=np.array([VX0,VY0,VZ0,VS,ES,X0,Y0,*SUN,VZ0+(NZ-2)*VS],np.float32);up=np.ctypeslib.ndpointer(np.uint8,flags='C')
L.bake.argtypes=[fp,fp,ip,fp,fp,up,fp,fp,ci,fp,fp,ci,ci,fp]
G4=np.ascontiguousarray(np.where(WAT>G,WAT,G),np.float32)
def bake(P,N_,spp):
    o=np.zeros((len(P),4),np.float32);L.bake(A,E4,di,df,G4,K,FS,LAMP,len(LAMP),np.ascontiguousarray(P,np.float32),np.ascontiguousarray(N_,np.float32),len(P),spp,o);print('baked',len(P),round(time.time()-t0),flush=True);return o
def smooth(o,F_,n,it=2):
    from scipy.sparse import coo_matrix
    i=np.r_[F_[:,0],F_[:,1],F_[:,2],F_[:,1],F_[:,2],F_[:,0]].astype(np.int64);j=np.r_[F_[:,1],F_[:,2],F_[:,0],F_[:,0],F_[:,1],F_[:,2]].astype(np.int64)
    M=coo_matrix((np.ones(len(i),np.float32),(i,j)),shape=(n,n)).tocsr();d=np.asarray(M.sum(1)).ravel()+1.
    for _ in range(it): o=(M@o+o)/d[:,None]
    return o.astype(np.float32)
SPP=int(os.environ.get('SPP','32'));json.dump(dict(),open('data/x.json','w'))
out={}
for nm,(v,n,f_) in dict(rock=(V,N,F),ground=(gV,gN,gF),surf=(sV,sN,sF),hills=(hV,hN,hF)).items():
    o=smooth(bake(v,n,SPP if nm!='hills' else 8),f_,len(v),3);out[nm]=dict(nv=len(v),ni=f_.size)
    for k,a in dict(p=v,n=n,e=o,i=f_).items(): a.tofile(f'data/{nm}.{k}')
wV.tofile('data/water.p');wF.tofile('data/water.i');dep.tofile('data/water.d');out['water']=dict(nv=len(wV),ni=wF.size)
# light in the air: 8 m for how bright, 4 m for the beams
zs,ys,xs=np.meshgrid(np.arange(VZ0,VZ0+208,8.),np.arange(Y0,Y1,8.),np.arange(X0,X1,8.),indexing='ij');P=np.stack([xs,ys,zs],3).reshape(-1,3);a=vat(P[:,0],P[:,1],P[:,2])>-3;o=np.zeros((len(P),4),np.float32);o[a]=bake(P[a],np.zeros((a.sum(),3)),40)
sh=zs.shape;o=o.reshape(*sh,4);w=a.reshape(sh).astype(np.float32)
bl=lambda q:gaussian_filter(q,.8);ww=bl(w)+1e-3;o3=np.stack([bl(o[...,k]*w)/ww for k in range(3)]+[bl(o[...,3]*w)/ww],3)
for _ in range(2):
    m=w<.5;o3[m]=np.stack([gaussian_filter(o3[...,k]*w,1.5)/(gaussian_filter(w,1.5)+1e-3) for k in range(4)],3)[m]
np.float16(o3).tofile('data/flu.f16');out['flu']=dict(n=[sh[2],sh[1],sh[0]],o=[X0,Y0,VZ0],s=8)
zs,ys,xs=np.meshgrid(np.arange(VZ0,VZ0+208,4.),np.arange(Y0,Y1,4.),np.arange(X0,X1,4.),indexing='ij');P=np.stack([xs,ys,zs],3).reshape(-1,3);a=vat(P[:,0],P[:,1],P[:,2])>-2;o=np.zeros(len(P),np.float32);o[a]=bake(P[a],np.zeros((a.sum(),3)),1)[:,3]
np.uint8(np.clip(gaussian_filter(o.reshape(xs.shape),.55)*255,0,255)).tofile('data/beam.u8');out['beam']=dict(n=[xs.shape[2],xs.shape[1],xs.shape[0]],o=[X0,Y0,VZ0],s=4)
np.uint8(np.clip(A/24+.5,0,1)*255).tofile('data/field.u8');out['field']=dict(n=[NX,NY,NZ],o=[VX0,VY0,VZ0],s=VS)
enc=lambda d:np.round(np.clip(.5-d/16,0,1)*255).astype(np.uint8)
m1=np.minimum
cv2.imwrite('data/maskC.png',np.dstack([enc(m1(m1(LV['B']['B'],LV['C']['B']),np.maximum(BEACH,-(m1(LV['C']['G']-3,LV['C']['T']-1.5))))),enc(m1(m1(LV['B']['G'],LV['C']['G']),m1(LV['B']['T'],LV['C']['T']))),enc(m1(LV['B']['F'],LV['C']['F']))]))
cv2.imwrite('data/maskS.png',np.dstack([enc(LV['S']['B']),enc(m1(LV['S']['G'],LV['S']['T'])),enc(LV['S']['F'])]))
G.tofile('data/G.f32')
out['sun']=SUN.tolist();out['lamps']=LJ;out['map']=[X0,Y0,GX.shape[1],GX.shape[0]];json.dump(out,open('data/geo.json','w'));print(time.time()-t0)
FS.tofile('data/FS.f32')
def surf(As,wat):
    k=np.zeros(GX.shape,np.uint8)
    for q,v in(('turf',1),('F',2),('G',3),('T',2),('B',4)):
        for A_ in As: k[A_[q]<0]=v
    if wat: k[(BEACH<0)&(k<2)]=4; k[WAT>G]=5
    return k
surf([LV['B'],LV['C']],1).tofile('data/surf.u8');surf([LV['S']],0).tofile('data/surfS.u8')
