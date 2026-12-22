# python3 bake.py [holes...] : what is drawn, assets/valley/land.bin (once, hole 0) and hole-N.bin (near each hole), then the
# module again with the trees the ball can hit. After build.sh. About 5 minutes for all nine.
import sys;ARG=[int(v) for v in sys.argv[1:]]
exec(open('module.py').read().split("if os.path.exists('data/bodies.json')")[0])
import gzip,struct,subprocess
AS=ROOT+'assets/valley/';os.makedirs(AS,exist_ok=True);rs=np.random.RandomState(5)
class Blob:
    def __init__(s): s.p=[];s.n=0
    def add(s,a): b=np.ascontiguousarray(a).tobytes();o=s.n;s.p.append(b+b'\0'*(-len(b)%4));s.n+=len(s.p[-1]);return o
def pack(head,B):
    j=json.dumps(head,separators=(',',':'),default=float).encode();j+=b' '*(-len(j)%4);return gzip.compress(struct.pack('<I',len(j))+j+b''.join(B.p),9)
def lit(P,N_):
    np.c_[P,N_].astype(np.float32).tofile('data/pts.bin');subprocess.run(['./light',str(NX//4),str(NY//4),'data/pts.bin','data/lit.bin'],check=True);return np.maximum(np.fromfile('data/lit.bin',np.uint8).reshape(-1,2),[[36,0]])
def seen(E,P,N_):
    np.asarray(E,np.float32).tofile('data/eyes.f32');np.c_[P,N_].astype(np.float32).tofile('data/vp.f32');subprocess.run(['./vis',str(NX//4),str(NY//4),'data/eyes.f32','data/vp.f32','data/vis.u8'],check=True);return np.fromfile('data/vis.u8',np.uint8)>0
def simp(P,N_,D,T,rings):
    with open('data/s.in','wb') as f: f.write(struct.pack('<II',len(P),T.size));[f.write(np.ascontiguousarray(a).tobytes()) for a in(P.astype(np.float32),N_.astype(np.float32),D.astype(np.float32),T.astype(np.uint32))]
    print(subprocess.run(['node','simp.mjs','data/s.in','data/s.out']+rings,check=True,capture_output=True,text=True).stdout,end='');b=np.fromfile('data/s.out',np.uint32);return b[1:].reshape(-1,3)
def compact(T,*A): u=np.unique(T);m=np.zeros(u.max()+1 if len(u) else 0,np.int64);m[u]=np.arange(len(u));return (m[T],)+tuple(a[u] for a in A)
def chunks(B,name,P,N_,C,T,size=420.):          # split where the eye can drop a piece; small numbers that squeeze well
    out=[];c=P[T].mean(1);key=np.floor(c[:,0]/size).astype(int)*100+np.floor(c[:,1]/size).astype(int) if size<1e4 else np.zeros(len(T),int)
    for k in np.unique(key):
        t=T[key==k];_,fi=np.unique(t.ravel(),return_index=True);order=t.ravel()[np.sort(fi)];mp=np.zeros(len(P),np.int64);mp[order]=np.arange(len(order));t=mp[t].ravel();p=P[order];org=np.floor(p.min(0));q=np.round((p-org)/.02).astype(np.int64)
        hi=np.r_[0,np.maximum.accumulate(t)[:-1]+1];d=(hi-t);assert d.min()>=0
        wide=len(order)>65535;dq=np.diff(q,axis=0,prepend=q[:1]*0).astype(np.int64).astype(np.uint16)
        out.append(dict(k=name,nv=len(order),ni=len(t),p=[int(v) for v in org],v=B.add(dq.T.copy()),n=B.add(np.clip(np.round(N_[order]*127),-127,127).astype(np.int8).T.copy()),c=B.add(C[order].astype(np.uint8).T.copy()),i=B.add(d.astype(np.uint32 if wide else np.uint16)),w=int(wide)))
    return out
enc=lambda d:np.round(np.clip(.5-d/16,0,1)*255).astype(np.uint8)
def eyes(h):
    E=[]
    for t in h['tz']: E+=[(t[0],t[1],t[3]+2.2),(t[0]-12*np.cos(t[2]),t[1]-12*np.sin(t[2]),t[3]+16)]
    v=np.array(h['line'][-1],float)-np.array(h['line'][0],float);v/=np.hypot(*v);zt=h['tz'][0][3];zg=float(samp(G,*h['pin']))
    for l in LN(h):
        d=dens(l,38)
        for i,a in enumerate(d): z=max(float(samp(G,*a)),min(zt,zg)-6);E.append((*a,z+2.4));E.append((*a,z+24))
    for a in dens(h['line'],75):
        z=max(float(samp(G,*a)),min(zt,zg)-6)
        for o,u in((-38,46),(38,40)): E.append((a[0]-v[1]*o,a[1]+v[0]*o,z+u))
    return np.array(E)
# ---------- the rock ----------
VT=np.dtype([('p','<f4',3),('n','<f4',3),('c','u1',4)])
def rdm(f): b=open(f,'rb').read();nv,ni=struct.unpack('<ii',b[:8]);return np.frombuffer(b,VT,nv,8),np.frombuffer(b,'<u4',ni,8+nv*VT.itemsize).reshape(-1,3)
def weld(v,t):
    k=np.round(v['p']*100).astype(np.int64);k-=k.min(0);u,fi,inv=np.unique((k[:,0]*400000+k[:,1])*20000+k[:,2],return_index=True,return_inverse=True);t=inv[t];t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])];return v[fi],t
v,t=weld(*rdm('data/rock.bin'));P=v['p'].astype(np.float64);Nn=v['n'].copy();C=v['c'].copy();tf=samp(turf,P[:,0],P[:,1])
C[:,2]=255*np.clip(ss(.45,.75,Nn[:,2]+.16*samp(N(13,91,2),P[:,0],P[:,1]))*ss(76,66,P[:,2])*ss(12,30,tf),0,1)          # jungle hangs on below the top; the top is bare
hi1=np.minimum(m1,m2);lowm=cv2.erode(cv2.resize(low,(NX//4,NY//4),interpolation=cv2.INTER_AREA),np.ones((9,9)));keep=P[:,2]>samp(cv2.resize(lowm,(NX,NY)),P[:,0],P[:,1])-3
edge=np.where(lev==3,-m2,np.where(lev==2,-m1,np.where(lev==1,gorge,-99))).astype(np.float32);under=(Nn[:,2]>.6)&(np.abs(P[:,2]-samp(G,P[:,0],P[:,1])+.4)<1.3)&(samp(edge,P[:,0],P[:,1])>4.5)&(samp(cv2.dilate(WALL.astype(np.float32),np.ones((5,5))),P[:,0],P[:,1])<.01)
t=t[keep[t].all(1)&~under[t].all(1)];say('rock',len(P),len(t))
# ---------- ground beyond and beneath the field: four sorts (0 floor, 1 gorge bed, 2 slab and blocks, 3 the bare top) ----------
KC=np.array([0,85,170,255],np.uint8);mar=lambda q:np.where(q<13,-.5,-2.2)
DR={}                                                     # which sort each node of a hole's field draws; 9 none
for h in H:
    F=OUTH[h['n']-1]['field'];X,Y=FR[h['n']][1](*np.meshgrid(F['x0']+np.arange(F['nx'])*CELL,F['z0']+np.arange(F['nz'])*CELL));r,z,_,_=stand(X,Y);L=near_(lev,X,Y);q=mar(S2(turf,X,Y));g=S2(gorge,X,Y)
    d=np.full(X.shape,9,np.uint8);d[r==0]=np.where(g<0,1,0)[r==0];k=r==1;d[k&(L==1)&(-g<q)]=0;d[k&(L==2)&(S2(m1,X,Y)<q)]=3;d[k&(L==3)&(S2(m2,X,Y)<q)]=2;DR[h['n']]=d
def region(h,x,y):
    F=OUTH[h['n']-1]['field'];a,b=FR[h['n']][0](x,y);i=np.round((a-F['x0'])/CELL).astype(int);j=np.round((b-F['z0'])/CELL).astype(int);inn=(i>1)&(j>1)&(i<F['nx']-2)&(j<F['nz']-2);return inn,DR[h['n']][np.clip(j,0,F['nz']-1),np.clip(i,0,F['nx']-1)]
def grid(A,ok,st,cut,x0=2,x1=NX-3,y0=2,y1=NY-3):
    ax=np.arange(x0,x1+.01,st);ay=np.arange(y0,y1+.01,st);x,y=np.meshgrid(ax,ay);x=x.ravel();y=y.ravel();z=samp(A,x,y);e=max(.8,st*.4);n=np.stack([-(samp(A,x+e,y)-samp(A,x-e,y))/(2*e),-(samp(A,x,y+e)-samp(A,x,y-e))/(2*e),np.ones_like(x)],1);n/=np.linalg.norm(n,axis=1,keepdims=True);k=ok(x,y);w=len(ax)
    i,j=np.meshgrid(np.arange(len(ay)-1),np.arange(w-1),indexing='ij');a=(i*w+j).ravel();Q=np.stack([a,a+1,a+w+1,a+w],1);Q=Q[k[Q].all(1)&(np.ptp(z[Q],1)<cut)];return np.stack([x,y,z],1),n,np.r_[Q[:,[0,1,2]],Q[:,[0,2,3]]]
mt=lambda x,y:mar(samp(turf,x,y))
GR=[grid(LF,lambda x,y:(-samp(gorge,x,y)<mt(x,y))&(samp(hi1,x,y)>-4),2.5,6.),grid(L0,lambda x,y:(samp(gorge,x,y)<4)&(samp(hi1,x,y)>-4),2.5,6.),grid(LS,lambda x,y:samp(m2,x,y)<mt(x,y),2.5,6.),grid(LT,lambda x,y:samp(m1,x,y)<mt(x,y),2.5,6.)]
say('ground',[len(g[2]) for g in GR])
exec(open('plants.py').read());say({k:len(v) for k,v in PLANTS.items()})
# ---------- the whole valley once ----------
def water(mask,z,kind,st=8.):
    ax=np.arange(0,NX-1,st);ay=np.arange(0,NY-1,st);x,y=np.meshgrid(ax,ay);k=samp(mask,x.ravel(),y.ravel())<0;w=len(ax);i,j=np.meshgrid(np.arange(len(ay)-1),np.arange(w-1),indexing='ij');a=(i*w+j).ravel();Q=np.stack([a,a+1,a+w+1,a+w],1);Q=Q[k[Q].any(1)];p=np.stack([x.ravel(),y.ravel(),np.full(x.size,float(z))],1)
    T_,p,n=compact(np.r_[Q[:,[0,1,2]],Q[:,[0,2,3]]],p,p*0+[0,0,1.]);return T_,p,n,np.tile([255,255,kind,255],(len(p),1))
if not ARG or 0 in ARG:
    B=Blob();hd={};W4=np.where(lev==1,np.minimum(TAR,np.maximum(LAKE,.5)),np.where(lev==0,wat,99)).astype(np.float32);gm=np.stack([enc(A[::2,::2]) for A in(dF,np.minimum(dG,dT),dB,W4)]);hd['mask']=dict(o=B.add(gm),nx=gm.shape[2],ny=gm.shape[1],x0=X0-1,y0=Y0-1,w=2.*gm.shape[2],h=2.*gm.shape[1])
    hd['water']=[c for a in((np.maximum(wat-5,gorge-3),WL,0),(LAKE-6,4.15,128),(np.maximum(UP-3,m1+1),78.9,255)) for c in chunks(B,'water',*[water(*a)[i] for i in(1,2,3,0)],1e5)]
    hd['greens']=[[h['pin'][0],float(samp(G,*h['pin'])),-h['pin'][1]] for h in H]
    # tables out on the plain, broken along the same joints: the same rock program on a grid of its own
    os.makedirs('data/far',exist_ok=True);SH=(560,560);fx,fy=np.meshgrid(np.arange(560,dtype=np.float32),np.arange(560,dtype=np.float32));big_=np.full(SH,300,np.float32);far=[]
    TB=[[(150,190),(330,170),(420,250),(400,400),(250,420),(160,330)],[(200,120),(330,150),(345,430),(210,410)],[(140,230),(300,150),(440,210),(300,300),(290,390),(170,380)],[(250,250),(320,262),(312,330),(244,318)]]
    for i,S_ in enumerate(TB):
        d=psd([(a,b) for a,b in S_],150)[:560,:560];top_=[96,108,88,118][i];F_=dict(mf=big_,Tf=big_*0-60,m1=d,T1=top_+3*N(40,70+i,2)[:560,:560],m2=big_,T2=big_*0,G=big_*0,turf=big_*0+80,low=6+38*np.exp(-np.clip(d,0,300)/26),bed=big_*0-30,lev=big_*0+1,nw=big_*0+1)
        for k,A in F_.items(): A.astype(np.float32).tofile(f'data/far/{k}.f32')
        open('data/far/shard.txt','w').write('0');subprocess.run(['./mesh','4.5','560','560','data/far.bin'],check=True,stdout=subprocess.DEVNULL,env={**os.environ,'LV':'data/far'})
        v2,t2=weld(*rdm('data/far.bin'));p2=v2['p'].astype(np.float64);n2=v2['n'].copy();c2=v2['c'].copy();lw=F_['low'];t2=t2[(p2[:,2]>samp(np.pad(lw,((0,NY-560),(0,NX-560)),mode='edge'),p2[:,0],p2[:,1])-9)[t2].any(1)];c2[:,2]=255*(ss(.45,.75,n2[:,2])*ss(top_-6,top_-16,p2[:,2]))
        T_,p,n,c=compact(t2,p2-[290,280,0],n2,c2);T_=simp(p,n,np.full(len(p),9.),T_,['0:20']);T_,p,n,c=compact(T_,p,n,c)
        ax=np.arange(20,541,20.);qx,qy=np.meshgrid(ax,ax);qz=samp(np.pad(lw,((0,NY-560),(0,NX-560)),mode='edge'),qx.ravel(),qy.ravel())-3;w=len(ax);a_,b_=np.meshgrid(np.arange(w-1),np.arange(w-1),indexing='ij');a_=(a_*w+b_).ravel();dd=samp(np.pad(d,((0,NY-560),(0,NX-560)),mode='edge'),qx.ravel(),qy.ravel());sk=np.r_[np.stack([a_,a_+1,a_+w+1],1),np.stack([a_,a_+w+1,a_+w],1)];sk=sk[((dd<150)&(dd>-30))[sk].all(1)];ps=np.stack([qx.ravel()-290,qy.ravel()-280,qz],1);ns=np.tile([0,0,1.],(len(ps),1));cs=np.tile([255,255,255,255],(len(ps),1))
        T_=np.r_[T_,sk+len(p)];p=np.r_[p,ps];n=np.r_[n,ns];c=np.r_[c,cs];T_,p,n,c=compact(T_,p,n,c);far.append(chunks(B,'far',p,n,c,T_,1e5)[0])
    hd['far']=far;open(AS+'land.bin','wb').write(pack(hd,B));say('land.bin',os.path.getsize(AS+'land.bin')//1000,'kB',[f['ni']//3 for f in far],[f['ni']//3 for f in hd['water']])
BD=json.load(open('data/bodies.json')) if ARG and os.path.exists('data/bodies.json') else [[] for _ in H]
for h in H:
    n=h['n']
    if ARG and n not in ARG: continue
    B=Blob();hd=dict(n=n,mesh=[]);E=eyes(h);K=KT[n];tri={}
    D=K.query(P[:,:2])[0];see=seen(E,P,Nn);see|=(D<30);T_=t[see[t].any(1)]
    T_,p,nn,c,d=compact(T_,P,Nn,C,D);T_=simp(p,nn,d,T_,['0:.2','30:.6','70:1.4','140:2.8','280:5','520:9']);T_,p,nn,c=compact(T_,p,nn,c);tri['rock']=len(T_);hd['mesh']+=chunks(B,'rock',p,nn,c,T_)
    PP,NN,CC,TT_=[],[],[],[];o=0
    for kd,(p,nn,T_) in enumerate(GR):
        inn,r=region(h,p[:,0],p[:,1]);dr=inn&(r==kd);T_=T_[~dr[T_].all(1)];u=np.unique(T_);see=np.zeros(len(p),bool);see[u]=seen(E,p[u]+[0,0,1.2],nn[u]) if len(u) else False;T_=T_[see[T_].any(1)]
        if not len(T_): continue
        T_,p,nn=compact(T_,p,nn);T_=simp(p,nn,K.query(p[:,:2])[0],T_,['0:.06','60:.3','140:1','400:2.6'])
        if not len(T_): continue
        T_,p,nn=compact(T_,p,nn);inn,r=region(h,p[:,0],p[:,1]);p=p.copy();p[:,2]-=np.where(inn,.12,0)
        PP.append(p);NN.append(nn);CC.append(np.c_[lit(p,nn),np.full(len(p),KC[kd]),np.full(len(p),255)]);TT_.append(T_+o);o+=len(p)
    p,nn,c,T_=[np.concatenate(a) for a in(PP,NN,CC,TT_)];tri['ground']=len(T_);hd['mesh']+=chunks(B,'ground',p,nn,c,T_,600.)
    # light on the hole's own ground, every other node; which nodes its own ground is drawn from
    F=OUTH[n-1]['field'];Wd=FR[n][1];ax=F['x0']+np.arange(0,F['nx']+1,2)*CELL;az=F['z0']+np.arange(0,F['nz']+1,2)*CELL;X,Y=Wd(*np.meshgrid(ax,az));_,z,_,_=stand(X,Y);l=lit(np.stack([X.ravel(),Y.ravel(),z.ravel()],1),np.tile([0,0,1.],(X.size,1))).astype(np.uint8);hd['light']=dict(o=B.add(l.T.copy()),nx=len(ax),nz=len(az));hd['draw']=B.add(DR[n])
    # the mown shapes as distances, half a metre a cell, and the tar and the river's edge
    Q=np.concatenate([dens(l_,20) for l_ in LN(h)]+[np.array([t_[:2] for t_ in h['tees']])]);x0,y0=np.floor(Q.min(0)-70);x1,y1=np.ceil(Q.max(0)+70);mx=np.arange(x0,x1,.5)+.25;my=np.arange(y0,y1,.5)+.25;MX,MY=np.meshgrid(mx,my);W4=np.where(lev==1,np.minimum(TAR,np.maximum(LAKE,.5)),np.where(lev==0,wat,99)).astype(np.float32);M_=np.stack([enc(samp(A,MX,MY)) for A in(dF,np.minimum(dG,dT),dB,W4)]);hd['mask']=dict(o=B.add(M_),nx=len(mx),ny=len(my),x0=float(x0),y0=float(y0),w=float(x1-x0),h=float(y1-y0))
    hd['props']={};BD[n-1]=pickplants(h,E,hd,B,tri)
    open(AS+f'hole-{n}.bin','wb').write(pack(hd,B));say('hole',n,tri,'kB',os.path.getsize(AS+f'hole-{n}.bin')//1000)
json.dump(BD,open('data/bodies.json','w'))
subprocess.run(['python3','module.py'],check=True,stdout=subprocess.DEVNULL);say('module again, with its trees')
