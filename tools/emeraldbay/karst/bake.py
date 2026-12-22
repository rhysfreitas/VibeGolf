# python3 bake.py [holes...] : what is drawn, assets/karst/land.bin (once) and hole-N.bin (near each hole), then the module
# again with the trees the ball can hit. After build.sh. About 6 minutes for all nine.
import sys;ARG=[int(v) for v in sys.argv[1:]]
exec(open('module.py').read().split("if os.path.exists('data/bodies.json')")[0])
import gzip,struct,subprocess
AS=ROOT+'assets/karst/';os.makedirs(AS,exist_ok=True);rs=np.random.RandomState(5)
class Blob:
    def __init__(s): s.p=[];s.n=0
    def add(s,a): b=np.ascontiguousarray(a).tobytes();o=s.n;s.p.append(b+b'\0'*(-len(b)%4));s.n+=len(s.p[-1]);return o
def pack(head,B):
    j=json.dumps(head,separators=(',',':'),default=float).encode();j+=b' '*(-len(j)%4);return gzip.compress(struct.pack('<I',len(j))+j+b''.join(B.p),9)
def lit(P,N_):
    np.c_[P,N_].astype(np.float32).tofile('data/pts.bin');subprocess.run(['./light',str(NX//4),str(NY//4),'data/pts.bin','data/lit.bin'],check=True);return np.fromfile('data/lit.bin',np.uint8).reshape(-1,2)
def seen(E,P,N_):
    np.asarray(E,np.float32).tofile('data/eyes.f32');np.c_[P,N_].astype(np.float32).tofile('data/vp.f32');subprocess.run(['./vis',str(NX//4),str(NY//4),'data/eyes.f32','data/vp.f32','data/vis.u8'],check=True);return np.fromfile('data/vis.u8',np.uint8)>0
def simp(P,N_,D,T,rings):
    with open('data/s.in','wb') as f: f.write(struct.pack('<II',len(P),T.size));[f.write(np.ascontiguousarray(a).tobytes()) for a in(P.astype(np.float32),N_.astype(np.float32),D.astype(np.float32),T.astype(np.uint32))]
    print(subprocess.run(['node','simp.mjs','data/s.in','data/s.out']+rings,check=True,capture_output=True,text=True).stdout,end='');b=np.fromfile('data/s.out',np.uint32);return b[1:].reshape(-1,3)
def compact(T,*A): u=np.unique(T);m=np.zeros(u.max()+1 if len(u) else 0,np.int64);m[u]=np.arange(len(u));return (m[T],)+tuple(a[u] for a in A)
def chunks(B,name,P,N_,C,T,size=420.):          # split where the eye can drop a piece; small numbers that squeeze well
    out=[];c=P[T].mean(1);key=np.floor(c[:,0]/size).astype(int)*100+np.floor(c[:,1]/size).astype(int)*(size<1e4) if size<1e4 else np.zeros(len(T),int)
    for k in np.unique(key):
        t=T[key==k];_,fi=np.unique(t.ravel(),return_index=True);order=t.ravel()[np.sort(fi)];mp=np.zeros(len(P),np.int64);mp[order]=np.arange(len(order));t=mp[t].ravel();p=P[order];org=np.floor(p.min(0));q=np.round((p-org)/.02).astype(np.int64)
        hi=np.r_[0,np.maximum.accumulate(t)[:-1]+1];d=(hi-t);assert d.min()>=0
        wide=len(order)>65535;dq=np.diff(q,axis=0,prepend=q[:1]*0).astype(np.int64).astype(np.uint16 if True else 0)
        out.append(dict(k=name,nv=len(order),ni=len(t),p=[int(v) for v in org],v=B.add(dq.T.copy()),n=B.add(np.clip(np.round(N_[order]*127),-127,127).astype(np.int8).T.copy()),c=B.add(C[order].astype(np.uint8).T.copy()),i=B.add(d.astype(np.uint32 if wide else np.uint16)),w=int(wide)))
    return out
enc=lambda d:np.round(np.clip(.5-d/16,0,1)*255).astype(np.uint8)
def dens(P,st):
    P=np.array([p[:2] for p in P],float);o=[]
    for a,b in zip(P[:-1],P[1:]): n=max(1,int(np.hypot(*(b-a))/st));o+=[a+(b-a)*t for t in np.linspace(0,1,n,endpoint=False)]
    return np.array(o+[P[-1]])
LN=lambda h:[h[k] for k in('line','bold','bold2') if h.get(k)]
KT={h['n']:cKDTree(np.concatenate([dens(l,8) for l in LN(h)]+[np.array([t[:2] for t in h['tees']])])) for h in H}
def eyes(h):
    E=[]
    for t in h['tz']: E+=[(t[0],t[1],t[3]+2.2),(t[0]-12*np.cos(t[2]),t[1]-12*np.sin(t[2]),t[3]+16)]
    for l in LN(h):
        for a in dens(l,38): z=float(samp(G,*a));E.append((*a,z+2.4))
    for a in dens(h['line'],75):
        z=float(samp(G,*a));v=np.array(h['line'][-1],float)-np.array(h['line'][0],float);v/=np.hypot(*v)
        for o,u in((0,26),(-38,46),(38,40)): E.append((a[0]-v[1]*o,a[1]+v[0]*o,z+u))
    return np.array(E)
# ---------- the rock ----------
VT=np.dtype([('p','<f4',3),('n','<f4',3),('c','u1',4)])
def rdm(f): b=open(f,'rb').read();nv,ni=struct.unpack('<ii',b[:8]);return np.frombuffer(b,VT,nv,8),np.frombuffer(b,'<u4',ni,8+nv*VT.itemsize).reshape(-1,3)
def weld(v,t):
    k=np.round(v['p']*100).astype(np.int64);k-=k.min(0);u,fi,inv=np.unique((k[:,0]*400000+k[:,1])*20000+k[:,2],return_index=True,return_inverse=True);t=inv[t];t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])];return v[fi],t
v,t=weld(*rdm('data/rock.bin'));P=v['p'].astype(np.float64);Nn=v['n'].copy();C=v['c'].copy();tf=samp(turf,P[:,0],P[:,1]);tf=np.where(P[:,2]>samp(G,P[:,0],P[:,1])+14,99,tf)
C[:,2]=255*np.clip(ss(.42,.68,Nn[:,2]+.12*samp(N(13,91,2),P[:,0],P[:,1]))*ss(4,12,tf+6*(P[:,2]<20))*ss(5,9,P[:,2]),0,1);keep=P[:,2]>-1.4;t=t[keep[t].all(1)];say('rock',len(P),len(t))
# ---------- ground beyond and beneath the field ----------
def region(h,x,y):                                        # what the hole's own field draws at a spot
    F=OUTH[h['n']-1]['field'];L=FR[h['n']][0];a,b=L(x,y);i=np.round((a-F['x0'])/CELL).astype(int);j=np.round((b-F['z0'])/CELL).astype(int);inn=(i>1)&(j>1)&(i<F['nx']-2)&(j<F['nz']-2);return inn,DR[h['n']][np.clip(j,0,F['nz']-1),np.clip(i,0,F['nx']-1)]
XT=lambda n:12 if n==8 else 7 if n in(1,2,3,5) else 2
def patchat(x,y):                                         # finer ground at the lips you stand on
    m=np.zeros(np.shape(x),bool)
    for h in H:
        for a,b,*_ in h['tz']: r=9+XT(h['n']);m|=(np.abs(x-a)<r)&(np.abs(y-b)<r)
    return m
tp=np.where(top,G,T1).astype(np.float32);STEP=ss(2.,4.,tp-low);RL=(tp-2.4*ss(-2.4,-.2,m1)*(T1>8)*STEP-2.4*np.where(SINK<30,ss(2.3,1.3,hole),0)*(tp>30)).astype(np.float32)
RLf=lambda x,y:samp(tp,x,y)-2.4*ss(-2.4,-.2,samp(m1,x,y))*(samp(T1,x,y)>8)*samp(STEP,x,y)-2.4*np.where(samp(SINK,x,y)<30,ss(2.3,1.3,samp(hole,x,y)),0)*(samp(tp,x,y)>30)   # the curl worked out where it is drawn, not read off the metre grid, or the lips are saw teeth
DR={}                                                     # 0 low ground drawn, 1 top drawn, 9 not drawn by the field
for h in H:
    F=OUTH[h['n']-1]['field'];X,Y=FR[h['n']][1](*np.meshgrid(F['x0']+np.arange(F['nx'])*CELL,F['z0']+np.arange(F['nz'])*CELL));r,z,_,_=stand(X,Y);tq=samp(turf,X,Y);ok1=(samp(m1,X,Y)<np.where(tq<14,-.6,-2.5))&(samp(hole,X,Y)>1.2)
    d=np.where(r==0,0,np.where((r==1)&ok1,1,9)).astype(np.uint8);d[(r==1)&ok1&(tq<24)&(samp(STEP,X,Y)>.2)&((samp(m1,X,Y)>-3.4)|(samp(hole,X,Y)<4.2))]=9;d[(d==0)&(samp(INC,X,Y)>.5)]=2;d[patchat(X,Y)]=9;DR[h['n']]=d
def grid(A,ok,st,x0,x1,y0,y1,cut):
    ax=np.arange(x0,x1+.01,st);ay=np.arange(y0,y1+.01,st);x,y=np.meshgrid(ax,ay);x=x.ravel();y=y.ravel();S_=A if callable(A) else lambda u,v:samp(A,u,v);z=S_(x,y);e=max(.8,st*.4);n=np.stack([-(S_(x+e,y)-S_(x-e,y))/(2*e),-(S_(x,y+e)-S_(x,y-e))/(2*e),np.ones_like(x)],1);n/=np.linalg.norm(n,axis=1,keepdims=True);k=ok(x,y,z);w=len(ax)
    i,j=np.meshgrid(np.arange(len(ay)-1),np.arange(w-1),indexing='ij');a=(i*w+j).ravel();Q=np.stack([a,a+1,a+w+1,a+w],1);Q=Q[k[Q].all(1)&(np.ptp(z[Q],1)<cut)];return np.stack([x,y,z],1),n,np.r_[Q[:,[0,1,2]],Q[:,[0,2,3]]]
lowok=lambda x,y,z:(z>-1.6)&~((samp(m1,x,y)<-9)&(samp(hole,x,y)>8))&~((samp(m2,x,y)<-14)&(samp(hole,x,y)>6)&(np.hypot((x-420)/70,(y-1541)/50)>1))
topok=lambda x,y,z:(samp(m1,x,y)<np.where(samp(turf,x,y)<14,-.6,-2.5))&(samp(hole,x,y)>1.2)
GL=grid(low,lambda x,y,z:lowok(x,y,z)&~patchat(x,y),2.5,X0+4,X1-4,Y0+4,Y1-4,6.);GTp=grid(tp,lambda x,y,z:topok(x,y,z)&~patchat(x,y),2.5,X0+4,X1-4,Y0+4,Y1-4,9.)
# the rims near the play: a fine strip that curls down into the rock
PX,PY=[np.array(q) for q in zip(*[tt[:2] for h in H for tt in h['tz']])]
RIM=grid(RLf,lambda x,y,z:(samp(m1,x,y)<-.5)&(samp(hole,x,y)>1.3)&(samp(turf,x,y)<26)&(samp(STEP,x,y)>.02)&((samp(m1,x,y)>-5.4)|(samp(hole,x,y)<6.2))&~patchat(x,y),.8,X0+4,X1-4,Y0+4,Y1-4,2.8)
PATCH={}
for h in H:
    q=[]
    for a,b,*_ in h['tz']:
        r=9+XT(h['n'])+2.4;st=.25 if h['n']==8 else .5 if XT(h['n'])>2 else .8
        q.append((a,b,r,st))
    PATCH[h['n']]=q
def patches(h):                                           # tee lips, each point drawn by the nearest tee only
    O=[];A=[(a,b,r,st) for k in H for a,b,r,st in PATCH[k['n']] if KT[h['n']].query([a,b])[0]<260]
    for i,(a,b,r,st) in enumerate(A):
        def own(x,y,i=i): D=np.stack([np.maximum(np.abs(x-c[0]),np.abs(y-c[1]))-c[2] for c in A]);return D[i]<D.min(0)+1.1
        g=lambda v:np.floor(v/st)*st
        for M_,o in((low,lambda x,y,z:lowok(x,y,z)&((samp(m1,x,y)>.4)|(samp(hole,x,y)<3))),(RLf,lambda x,y,z:(samp(m1,x,y)<-.4)&(samp(hole,x,y)>1.3))):
            p,n,T_=grid(M_,o,st,g(a-r),g(a+r)+st,g(b-r),g(b+r)+st,2.5)
            if len(T_): T_=T_[own(p[T_].mean(1)[:,0],p[T_].mean(1)[:,1])]
            if len(T_): O.append((p,n,T_,M_ is RLf))
    return O
say('ground',len(GL[2]),len(GTp[2]))
# ---------- plants, all of them, once ----------
PL_=open('plants.py').read();exec(PL_)
say({k:len(v) for k,v in PLANTS.items()})
# ---------- the whole bay once ----------
if not ARG or 0 in ARG:
    B=Blob();hd={};gm=np.stack([enc(dF[::2,::2]),enc(np.minimum(dG,dT)[::2,::2]),enc(dB[::2,::2]),np.uint8(255*np.clip(.5-LAND[::2,::2]/60,0,1))]);hd['mask']=dict(o=B.add(gm),nx=gm.shape[2],ny=gm.shape[1],x0=X0-1,y0=Y0-1,w=2.*gm.shape[2],h=2.*gm.shape[1])
    bd=low[::4,::4];bq=np.round(np.clip(bd,-60,20)*100).astype(np.int32);hd['bed']=dict(o=B.add(np.diff(bq,axis=1,prepend=0).astype(np.int16)),nx=bd.shape[1],ny=bd.shape[0],x0=X0-2,y0=Y0-2,w=4.*bd.shape[1],h=4.*bd.shape[0])
    hd['greens']=[[h['green'][0][0],float(samp(G,*h['green'][0][:2])),-h['green'][0][1]] for h in H];hd['sunDir']=[.47,.713,.52]
    subprocess.run(['./mesh','4.2',str(NX),str(NY),str(X0),str(Y0),'data/far.bin'],check=True,stdout=subprocess.DEVNULL);v2,t2=weld(*rdm('data/far.bin'));hd['far']=[]
    for a,b,r in((1880,1010,100),(60,700,95),(1180,1660,105),(1760,1610,85),(1742,610,85),(240,1010,90)):
        T_=t2[(np.hypot(v2['p'][:,0]-a,v2['p'][:,1]-b)<r)[t2].all(1)&(v2['p'][:,2]>-1.4)[t2].all(1)];T_,p,n,c=compact(T_,v2['p'].astype(np.float64)-[a,b,0],v2['n'],v2['c'].copy());c[:,2]=255*ss(.3,.6,n[:,2]);T_=simp(p,n,np.full(len(p),9.),T_,['0:8']);T_,p,n,c=compact(T_,p,n,c);hd['far'].append(chunks(B,'far',p,n,c,T_,1e5)[0])
    F_=[]
    for k in range(74): a=rs.uniform(0,2*np.pi);r=rs.uniform(1350,4300) if k>16 else rs.uniform(1200,1700);F_.append([int(rs.randint(0,6)),900+r*np.cos(a),-950-r*np.sin(a),float(rs.uniform(.9,1.9)),float(rs.uniform(0,6.28)),float(rs.uniform(.8,1.5))])
    hd['isles']=F_;open(AS+'land.bin','wb').write(pack(hd,B));say('land.bin',os.path.getsize(AS+'land.bin')//1000,'kB')
BD=json.load(open('data/bodies.json')) if ARG and os.path.exists('data/bodies.json') else [[] for _ in H]
for h in H:
    n=h['n']
    if ARG and n not in ARG: continue
    B=Blob();hd=dict(n=n,mesh=[]);E=eyes(h);K=KT[n];tri={}
    D=K.query(P[:,:2])[0];q=(D<2600);see=np.zeros(len(P),bool);see[q]=seen(E,P[q],Nn[q]);see|=D<(100 if n==8 else 70);T_=t[see[t].any(1)]
    T_,p,nn,c,d=compact(T_,P,Nn,C,D);T_=simp(p,nn,d,T_,['0:.09','35:.26','70:.6','140:1.2','280:2.4','600:5']);T_,p,nn,c=compact(T_,p,nn,c);tri['rock']=len(T_);hd['mesh']+=chunks(B,'rock',p,nn,c,T_)
    parts=[]
    for (p,nn,T_),isT in((GL,0),(GTp,1)):
        inn,r=region(h,p[:,0],p[:,1]);dr=inn&((r==1)==(isT==1))&(r<9);T_=T_[~dr[T_].all(1)];u=np.unique(T_);see=np.zeros(len(p),bool);d=K.query(p[u][:,:2])[0];see[u]=seen(E,p[u]+[0,0,1.2],nn[u]) if len(u) else False;T_=T_[see[T_].any(1)]
        if not len(T_): continue
        T_,p,nn=compact(T_,p,nn);d=K.query(p[:,:2])[0];inn,_=region(h,p[:,0],p[:,1]);T_=simp(p,nn,d,T_,['0:.05','60:.2','140:.6','400:1.8']);T_,p,nn=compact(T_,p,nn);inn,_=region(h,p[:,0],p[:,1]);p=p.copy();p[:,2]-=np.where(inn,.10,0);parts.append((p,nn,T_,isT))
    T_,p,nn=RIM[2],RIM[0],RIM[1];T_=T_[K.query(p[T_].mean(1)[:,:2])[0]<220];
    if len(T_): T_,p,nn=compact(T_,p,nn);T_=simp(p,nn,K.query(p[:,:2])[0],T_,['0:.05','60:.25']);T_,p,nn=compact(T_,p,nn);parts.append((p,nn,T_,1))
    for p,nn,T_,isT in patches(h):
        T_,p,nn=compact(T_,p,nn);T_=simp(p,nn,np.zeros(len(p)),T_,['0:.03']);T_,p,nn=compact(T_,p,nn);parts.append((p,nn,T_,isT))
    o=0;PP,NN,CC,TT_=[],[],[],[]
    for p,nn,T_,isT in parts: l=np.maximum(lit(p,nn),lit(p+[0,0,2.5],nn));PP.append(p);NN.append(nn);CC.append(np.c_[l,255*np.clip(isT+samp(INC,p[:,0],p[:,1]),0,1),np.full(len(p),255)]);TT_.append(T_+o);o+=len(p)
    p,nn,c,T_=[np.concatenate(a) for a in(PP,NN,CC,TT_)];tri['ground']=len(T_);hd['mesh']+=chunks(B,'ground',p,nn,c,T_,600.)
    # light on the hole's own ground, every other node; which cells its own ground is drawn from
    F=OUTH[n-1]['field'];Wd=FR[n][1];ax=F['x0']+np.arange(0,F['nx']+1,2)*CELL;az=F['z0']+np.arange(0,F['nz']+1,2)*CELL;X,Y=Wd(*np.meshgrid(ax,az));_,z,_,_=stand(X,Y);l=np.maximum(*[lit(np.stack([X.ravel(),Y.ravel(),np.maximum(z,0).ravel()+u_],1),np.tile([0,0,1.],(X.size,1))) for u_ in(0,2.5)]);hd['light']=dict(o=B.add(l.T.copy()),nx=len(ax),nz=len(az));hd['draw']=B.add(DR[n])
    # the mown shapes as distances, half a metre a cell; the sea bed, a metre and a half
    Q=np.concatenate([dens(l_,20) for l_ in LN(h)]+[np.array([t_[:2] for t_ in h['tees']])]);x0,y0=np.floor(Q.min(0)-56);x1,y1=np.ceil(Q.max(0)+56);mx=np.arange(x0,x1,.5)+.25;my=np.arange(y0,y1,.5)+.25;MX,MY=np.meshgrid(mx,my);M_=np.stack([enc(samp(dF,MX,MY)),enc(np.minimum(samp(dG,MX,MY),samp(dT,MX,MY))),enc(samp(dB,MX,MY))]);hd['mask']=dict(o=B.add(M_),nx=len(mx),ny=len(my),x0=float(x0),y0=float(y0),w=float(x1-x0),h=float(y1-y0))
    x0-=60;y0-=60;x1+=60;y1+=60;mx=np.arange(x0,x1,1.5)+.75;my=np.arange(y0,y1,1.5)+.75;bq=np.round(np.clip(samp(low,*np.meshgrid(mx,my)),-60,20)*100).astype(np.int32);hd['bed']=dict(o=B.add(np.diff(bq,axis=1,prepend=0).astype(np.int16)),nx=len(mx),ny=len(my),x0=float(x0),y0=float(y0),w=1.5*len(mx),h=1.5*len(my))
    hd['props']={};BD[n-1]=pickplants(h,E,hd,B,tri)
    open(AS+f'hole-{n}.bin','wb').write(pack(hd,B));say('hole',n,tri,'kB',os.path.getsize(AS+f'hole-{n}.bin')//1000)
json.dump(BD,open('data/bodies.json','w'))
subprocess.run(['python3','module.py'],check=True,stdout=subprocess.DEVNULL);say('module again, with its trees')
