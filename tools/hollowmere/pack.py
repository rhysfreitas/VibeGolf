# Packs the baked cave for the game: raw arrays into data/raw/, then pack.mjs squeezes them into assets/hollowmere/
exec(open('land.py').read())
import os;os.makedirs('data/raw',exist_ok=True)
A=np.load('data/A.npy');Z=np.load('data/land.npz');geo=json.load(open('data/geo.json'));H2=json.load(open('data/holes2.json'))
G=Z['G'];FS=Z['FS'];W_,Hh=G.shape[1],G.shape[0]
VS=2.;VX0,VY0,VZ0=-100.,20.,-14.
samp3=lambda A,x,y,z:map_coordinates(A,[(z-VZ0)/VS,(y-VY0)/VS,(x-VX0)/VS],order=1,mode='nearest')
w=lambda n,a:np.ascontiguousarray(a).tofile('data/raw/'+n)
# ---- the rock and air, every 4 m (signed metres to rock, clipped at 12)
f4=A[::2,::2,::2];w('vol.u8',np.uint8(np.clip(f4/24+.5,0,1)*255));meta=dict(vol=dict(n=[f4.shape[2],f4.shape[1],f4.shape[0]],o=[VX0,VY0,VZ0],s=4),map=[X0,Y0,W_,Hh],sun=geo['sun'],lamps=geo['lamps'])
# ---- heights every metre, in 1 cm steps from -40; the surface; what each metre plays as
q=lambda F:np.uint16(np.clip(np.round((F+40)*100),0,65535))
w('G.u16',q(G));w('S.u16',q(FS))
def surf(As,below):
    k=np.zeros(GX.shape,np.uint8)     # 0 stone, 1 rough, 2 fairway, 3 collar, 4 green, 5 tee, 6 sand, 7 beach, 8 water, 9 lost, 10 first cut
    F=np.minimum.reduce([a['F'] for a in As]);GR=np.minimum.reduce([a['G'] for a in As]);T_=np.minimum.reduce([a['T'] for a in As]);B_=np.minimum.reduce([a['B'] for a in As])
    k[np.minimum(np.minimum(F-6,GR-7),T_-3)<0]=1;k[F<1.3]=10;k[F<0]=2;k[GR<2.6]=3;k[GR<0]=4;k[T_<0]=5;k[B_<0]=6
    if below:
        k[(BEACH<0)&((k<2)|(k==10))]=7;k[(dCh<1)&(GX<1215)&~isB]=9;k[(SWm>0)&isB]=9;k[(WAT>G+.02)&(k!=5)&(k!=4)&(k!=2)]=8
    return k
isB=DB<0
kG=surf([LV['B'],LV['C']],True);kS=surf([LV['S']],False);w('kG.u8',kG);w('kS.u8',kS)
op=samp3(A,GX.ravel(),GY.ravel(),(FS-2.5).ravel()).reshape(GX.shape)>0;op&=~(LV['S']['T']<.8);w('open.u8',op.astype(np.uint8))   # no roof here: a hole in the surface
# ---- light: in the air (8 m), beams (4 m), on the ground (2 m) and the sun on it (0.5 m)
fl=np.fromfile('data/flu.f16',np.float16).astype(np.float32).reshape(*geo['flu']['n'][::-1],4);enc=lambda v:np.uint8(np.round(np.sqrt(np.clip(v/8.,0,1))*255))
fo=np.zeros(fl.shape,np.uint8);fo[...,:3]=enc(fl[...,:3]);fo[...,3]=np.uint8(np.clip(fl[...,3],0,1)*255);w('flu.u8',fo);w('beam.u8',np.fromfile('data/beam.u8',np.uint8));meta['flu']=geo['flu'];meta['beam']=geo['beam']
from scipy.interpolate import NearestNDInterpolator
def lm(nm,F):
    v=np.fromfile(f'data/{nm}.p',np.float32).reshape(-1,3);e=np.fromfile(f'data/{nm}.e',np.float32).reshape(-1,4)
    if nm=='surf': v=np.r_[v,np.fromfile('data/hills.p',np.float32).reshape(-1,3)];e=np.r_[e,np.fromfile('data/hills.e',np.float32).reshape(-1,4)]
    n=[W_//2,Hh//2];a=np.zeros((n[1],n[0],4),np.float64);i=np.clip(((v[:,0]-X0)/2).astype(int),0,n[0]-1);j=np.clip(((v[:,1]-Y0)/2).astype(int),0,n[1]-1);np.add.at(a,(j,i),np.c_[e[:,:3],np.ones(len(e))])
    m=a[...,3]>0;ii=edt(~m,return_distances=False,return_indices=True);c=(a[...,:3]/np.maximum(a[...,3:],1))[ii[0],ii[1]].astype(np.float32);c=cv2.GaussianBlur(c,(0,0),.8);return enc(c)
lg,ls_=lm('ground',G),lm('surf',FS);w('lmG.u8',lg);w('lmS.u8',ls_)
L=ctypes.CDLL('./cave.so');fp=np.ctypeslib.ndpointer(np.float32,flags='C')
sv=ctypes.CDLL('./sunv.so');sv.sunv.argtypes=[fp]+[ctypes.c_int]*3+[ctypes.c_float]*4+[fp,fp,ctypes.c_int,ctypes.c_int,ctypes.c_float,ctypes.c_float,fp,np.ctypeslib.ndpointer(np.uint8,flags='C')]
SUN=np.array(geo['sun'],np.float32);out=np.zeros((Hh*2,W_*2,2),np.uint8);sv.sunv(A,A.shape[2],A.shape[1],A.shape[0],VX0,VY0,VZ0,VS,np.ascontiguousarray(G),np.ascontiguousarray(FS),W_,Hh,X0,Y0,SUN,out);w('sun.u8',out);print('sun',out.mean((0,1)))
# ---- meshes: pos, normal, light; ground sheets again at 1 m
from scipy.ndimage import maximum_filter
turfS=Z['turfS'];vat=lambda x,y,z:samp3(A,np.asarray(x),np.asarray(y),np.asarray(z))
def sheet(H_,st,keep,dz=0):
    ax=np.arange(X0+4,X1-6,st);ay=np.arange(Y0+4,Y1-6,st);x,y=np.meshgrid(ax,ay);z=samp(H_,x,y)+dz;k=keep(x,y,z);e=.8
    qd=k[:-1,:-1]&k[1:,:-1]&k[:-1,1:]&k[1:,1:];zz=np.stack([z[:-1,:-1],z[1:,:-1],z[:-1,1:],z[1:,1:]]);qd&=(zz.max(0)-zz.min(0))<2.6*max(st,1.5)
    n=np.stack([-(samp(H_,x+e,y)-samp(H_,x-e,y))/(2*e),-(samp(H_,x,y+e)-samp(H_,x,y-e))/(2*e),np.ones_like(x)],2);n/=np.linalg.norm(n,axis=2,keepdims=True)
    m=x.shape[1];i=(np.arange(x.shape[0]-1)[:,None]*m+np.arange(m-1))[qd];f_=np.concatenate([np.stack([i,i+1,i+m],1),np.stack([i+1,i+m+1,i+m],1)]);u,inv=np.unique(f_,return_inverse=True)
    return np.stack([x,y,z],2).reshape(-1,3)[u].astype(np.float32),n.reshape(-1,3)[u].astype(np.float32),inv.reshape(-1,3).astype(np.uint32)
def op_(x,y,z): return maximum_filter((vat(x,y,z+3.0)>-.6)&(vat(x,y,z-2.5)<.8),4)
def save(nm,v,n,f_,e=None):
    v.astype(np.float32).tofile(f'data/raw/{nm}.p');n.astype(np.float32).tofile(f'data/raw/{nm}.n');f_.astype(np.uint32).tofile(f'data/raw/{nm}.i');(np.zeros((len(v),4),np.float32) if e is None else e.astype(np.float32)).tofile(f'data/raw/{nm}.e');print(nm,len(v),len(f_))
LEDGE=[(t,b) for h in H2 if h['n']==7 for t,b in list(zip(h['tees'],h['tb']))[:2]]     # the turf on the 7th's two ledges ends on their edges, not on the grid
def ledge(x,y,t,b): c,s_=np.cos(b),np.sin(b);return (x-t[0])*c+(y-t[1])*s_+2.3,-(x-t[0])*s_+(y-t[1])*c,c,s_
def keepS(x,y,z):
    k=vat(x,y,z-2.5)<-.2
    for t,b in LEDGE: u,v,_,_=ledge(x,y,t,b);k|=(u>-8.45)&(u<7.15)&(np.abs(v)<7.45)
    return (samp(turfS,x,y)<22)&k
def snapS(v,n,f_):
    for t,b in LEDGE:
        u,w_,c,s_=ledge(v[:,0],v[:,1],t,b);m=(np.abs(u)<9)&(np.abs(w_)<8)&((u<-7)|(u>5.7)|(np.abs(w_)>6))&(vat(v[:,0],v[:,1],v[:,2]-6)>-.2);uu=np.clip(u,-7,5.7)-2.3;ww=np.clip(w_,-6,6)
        v[m,0]=(t[0]+uu*c-ww*s_)[m];v[m,1]=(t[1]+uu*s_+ww*c)[m];v[m,2]=samp(FS,v[m,0],v[m,1])
    return v,n,f_
save('ground',*sheet(G,1.,op_));save('surf',*snapS(*sheet(FS,1.,keepS)));
rd=lambda n,k,t=np.float32:np.fromfile(f'data/{n}',t).reshape(-1,k)
save('hills',rd('hills.p',3),rd('hills.n',3),rd('hills.i',3,np.uint32));e=rd('rock.e',4).copy();e[:,:3]=np.sqrt(np.clip(e[:,:3]/8,0,1));save('rock',rd('rock.p',3),rd('rock.n',3),rd('rock.i',3,np.uint32),e)
wv=rd('water.p',3);save('water',wv,np.tile([[0,0,1.]],(len(wv),1)),rd('water.i',3,np.uint32))
# ---- what each hole can see, by 48 m cells
CS=48.;cx,cy=int(np.ceil(W_/CS)),int(np.ceil(Hh/CS));V=ctypes.CDLL('./vis.so');V.vis.argtypes=[fp]+[ctypes.c_int]*3+[fp,ctypes.c_float,fp,ctypes.c_int,ctypes.c_int,fp,fp,ctypes.c_int,ctypes.c_int,ctypes.c_float,ctypes.c_float,ctypes.c_float,ctypes.c_int,ctypes.c_int,np.ctypeslib.ndpointer(np.uint8,flags='C')]
meta['cs']=CS;meta['cn']=[cx,cy];seen=[]
for h in H2:
    pts=[]
    for P in [h['line']]+([h['bold']] if h['bold'] else [])+[[t,h['line'][1]] for t in h['tees']]:
        for a,b in zip(P[:-1],P[1:]):
            a=np.array(a,float);b=np.array(b,float);l=np.hypot(*(b-a));u=(b-a)/l
            for d in np.arange(-6,l+1,14.):
                for o in(-14,0,14):
                    x,y=a+u*d+np.array([-u[1],u[0]])*o
                    for lv in ((FS,2.),(FS,14.),(G,2.),(G,12.)):
                        if lv[0] is FS and h['n'] not in(6,7): continue
                        if h['n']==6 and lv[0] is G: continue
                        z=float(samp(lv[0],x,y))+lv[1]
                        if vat([x],[y],[z])[0]>1.: pts.append([x,y,z])
    pts=np.array(pts,np.float32);o_=np.zeros((cy,cx),np.uint8);V.vis(A,A.shape[2],A.shape[1],A.shape[0],np.array([VX0,VY0,VZ0],np.float32),VS,pts,len(pts),5000,np.ascontiguousarray(G),np.ascontiguousarray(FS),W_,Hh,X0,Y0,CS,cx,cy,o_);seen.append(o_.ravel().tolist());print(h['n'],len(pts),(o_>0).sum(),end=' | ')
meta['seen']=seen
# ---- outlines of greens and bunkers, in course metres
def outl(F,c):
    s=local([c],60);cs,_=cv2.findContours((cv2.resize(F[s],None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC)<0).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);r=[]
    for q_ in cs:
        if len(q_)<20: continue
        q_=q_[:,0].astype(float);k=5;q_=np.stack([np.convolve(np.r_[q_[-k:,i],q_[:,i],q_[:k,i]],np.ones(2*k+1)/(2*k+1),'valid') for i in(0,1)],1)[::3];r.append([[round(float((a+.5)/4-.5+GX[s][0,0]),2),round(float((b+.5)/4-.5+GY[s][0,0]),2)] for a,b in q_])
    return r
for h in H2:
    A_=LV[h['lev']];g=h['green'][0];ds=lambda L,c:min(np.hypot(p[0]-c[0],p[1]-c[1]) for p in L)
    h['gout']=min(outl(A_['G'],g[:2]),key=lambda L:ds(L,g[:2])+(0 if len(L)>40 else 99))
    h['bout']=[]
    for b in h['bk']:
        c=np.mean([l[:2] for l in b],0);L_=outl(A_['B'],c);
        for q_ in L_:
            if min(np.hypot(p[0]-l[0],p[1]-l[1])-max(l[2],l[3]) for p in q_ for l in b)<1.5 and q_ not in h['bout']: h['bout'].append(q_)
for h in H2:
    for b in h['gs']:
        c=np.mean(b,0);q_=min(outl(LV[h['lev']]['B'],c),key=lambda q:np.hypot(*(np.mean(q,0)-c)))
        if q_ not in h['bout']: h['bout'].append(q_)
meta['holes']=H2;json.dump(meta,open('data/raw/meta.json','w'))
import shutil
for n in('maskC','maskS'): shutil.copy(f'data/{n}.png','data/raw/')
print('packed')
