# python3 bake.py [holes...] : what is drawn, assets/aerie/land.bin (once; 0 to ask for it) and hole-N.bin (near each
# hole), then the module again with the pines the ball can hit. After build.sh. About five minutes for all nine.
import sys;ARG=[int(v) for v in sys.argv[1:]]
exec(open('module.py').read().split("if os.path.exists('data/bodies.json')")[0])
import gzip,struct,subprocess
from scipy.spatial import cKDTree
AS=ROOT+'assets/aerie/';os.makedirs(AS,exist_ok=True);rs=np.random.RandomState(5);LT=lambda L,x,y:samp(layers[L]['T'],x,y)
class Blob:
    def __init__(s): s.p=[];s.n=0
    def add(s,a): b=np.ascontiguousarray(a).tobytes();o=s.n;s.p.append(b+b'\0'*(-len(b)%4));s.n+=len(s.p[-1]);return o
def pack(head,B):
    j=json.dumps(head,separators=(',',':'),default=float).encode();j+=b' '*(-len(j)%4);return gzip.compress(struct.pack('<I',len(j))+j+b''.join(B.p),9)
def lit(P):
    np.asarray(P,np.float32).tofile('data/pts.bin');subprocess.run(['./light',str(NX//4),str(NY//4),'data/pts.bin','data/lit.bin',str(X0),str(Y0)],check=True);return np.fromfile('data/lit.bin',np.uint8).reshape(-1,2)
def seen(E,P,N_):
    if not len(P): return np.zeros(0,bool)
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
        wide=len(order)>65535;dq=np.diff(q,axis=0,prepend=q[:1]*0).astype(np.uint16)
        out.append(dict(k=name,nv=len(order),ni=len(t),p=[int(v) for v in org],v=B.add(dq.T.copy()),n=B.add(np.clip(np.round(N_[order]*127),-127,127).astype(np.int8).T.copy()),c=B.add(C[order].astype(np.uint8).T.copy()),i=B.add(d.astype(np.uint32 if wide else np.uint16)),w=int(wide)))
    return out
enc=lambda d:np.round(np.clip(.5-d/16,0,1)*255).astype(np.uint8)
def dens(P,st):
    P=np.array([p[:2] for p in P],float);o=[]
    for a,b in zip(P[:-1],P[1:]): n=max(1,int(np.hypot(*(b-a))/st));o+=[a+(b-a)*t for t in np.linspace(0,1,n,endpoint=False)]
    return np.array(o+[P[-1]])
LN=lambda h:[h[k] for k in('line','bold') if h.get(k)]
KT={h['n']:cKDTree(np.concatenate([dens(l,8) for l in LN(h)]+[np.array([t[:2] for t in h['tees']])])) for h in H}
def eyes(h):                                              # everywhere the game may look from: the tees, the play, over it, and the whole-hole view
    E=[];L=h['L']
    for t in h['tz']: E+=[(t[0],t[1],t[3]+2.2),(t[0]-12*np.cos(t[2]),t[1]-12*np.sin(t[2]),t[3]+16)]
    zz=t0_=h['tz'][0][3];gz=h['gz'];v=np.array(h['line'][-1],float)-np.array(h['line'][0],float);v/=np.hypot(*v)
    for l in LN(h):
        D=dens(l,38)
        for i,a in enumerate(D):
            on=samp(edge[L],*a)<-.5;z=float(LT(L,*a)) if on else t0_+(gz-t0_)*i/len(D);E.append((*a,z+(2.4 if on else 14)))
    for i,a in enumerate(dens(h['line'],70)):
        z=max(t0_,gz)
        for o,u in((0,26),(-45,50),(45,40)):
            if h['n']==8 and samp(edge[1],a[0]-v[1]*o,a[1]+v[0]*o)<12: u=8+u*.35;z=max(z-20,float(LT(0,*a)))
            E.append((a[0]-v[1]*o,a[1]+v[0]*o,z+u))
    return np.array(E)
# ---------- the rock ----------
turf=[np.minimum(np.minimum(dF[L]-7,dG[L]-7),np.minimum(dT[L]-3,dB[L])) for L in(0,1)]
VT=np.dtype([('p','<f4',3),('n','<f4',3),('c','u1',4)])
def rdm(f): b=open(f,'rb').read();nv,ni=struct.unpack('<ii',b[:8]);return np.frombuffer(b,VT,nv,8),np.frombuffer(b,'<u4',ni,8+nv*VT.itemsize).reshape(-1,3)
def weld(v,t):
    k=np.round(v['p']*100).astype(np.int64);k-=k.min(0);u,fi,inv=np.unique((k[:,0]*400000+k[:,1])*40000+k[:,2],return_index=True,return_inverse=True);t=inv[t];t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])];return v[fi],t
sn=A([np.cos(np.deg2rad(24)),-np.sin(np.deg2rad(24))]);dsail=sd(SAIL);RK=[]
for L in range(3):
    v,t=weld(*rdm(f'data/rock{L}.bin'));P=v['p'].astype(np.float64);Nn=v['n'].copy();C=v['c'].copy();depth=LT(L,P[:,0],P[:,1])-P[:,2]
    C[:,2]=255*np.clip(ss(.45,.75,Nn[:,2])*ss(9,2,depth)+.55*ss(.72,.9,Nn[:,2])*ss(120,20,depth),0,1)
    if L==2: k=(samp(dsail,P[:,0],P[:,1])<14)&(P[:,2]<130);g=Nn[:,0]*-sn[0]+Nn[:,1]*-sn[1];C[:,2]=np.where(k,255*ss(.25,.6,g)*ss(-62,-30,P[:,2])*np.clip(.78+1.5*samp(N(30,77,3),P[:,0]*.4+P[:,1]*.92,P[:,2]*2.2+500),0,1),C[:,2])
    pl=np.zeros((NY,NX),np.float32)                       # how far each piece's beds have dropped or tipped
    for bi,q in enumerate(B):
        if q['layer']==L: k=layers[L]['own']==bi;pl[k]=(q['sx']*(GX-q['at'][0])+q['sy']*(GY-q['at'][1]))[k]+(q['z']*7.3)%9
    C[:,3]=np.clip(128+near_(pl,P[:,0],P[:,1])*2,0,255);k=(P[:,2]>-136)[t].any(1);RK.append((P,Nn,depth,C,t[k]))
o=0;PA,NA,CA,TA_=[],[],[],[]
for P,Nn,_,C,t in RK: PA.append(P);NA.append(Nn);CA.append(C);TA_.append(t+o);o+=len(P)
P,Nn,C,t=[np.concatenate(a) for a in(PA,NA,CA,TA_)];say('rock',len(P),len(t))
# ---------- the ground on top ----------
def gridm(x,y,z,n,ok,w,rows,cut):
    i,j=np.meshgrid(np.arange(rows-1),np.arange(w-1),indexing='ij');a=(i*w+j).ravel();Q=np.stack([a,a+1,a+w+1,a+w],1);Q=Q[ok[Q].all(1)];Q=Q[np.ptp(z[Q],1)<cut];return np.stack([x,y,z],1),n,Q
def clip(p,n,T_,f):                                        # cut the ground off along the true edge, not along its squares
    i=f<0;c=i[T_].sum(1);full=T_[c==3];P2=[p];N2=[n];out=[full];o=len(p)
    for k in(1,2):
        t=T_[c==k];w=i[t] if k==1 else ~i[t]
        if not len(t): continue
        a=w.argmax(1);r=np.arange(len(t));A0,B0,C0=t[r,a],t[r,(a+1)%3],t[r,(a+2)%3];q=[]
        for Z in(B0,C0): u=(f[A0]/(f[A0]-f[Z]))[:,None];P2.append(p[A0]+(p[Z]-p[A0])*u);m=n[A0]+(n[Z]-n[A0])*u;N2.append(m/np.linalg.norm(m,axis=1,keepdims=True));q.append(o+r);o+=len(t)
        out+=[np.c_[A0,q[0],q[1]]] if k==1 else [np.c_[q[0],B0,C0],np.c_[q[0],C0,q[1]]]
    P2,N2,T2=np.concatenate(P2),np.concatenate(N2),np.concatenate(out);k=np.round(P2[:,:2]*500).astype(np.int64);k-=k.min(0);_,fi,inv=np.unique(k[:,0]*4000000+k[:,1],return_index=True,return_inverse=True);T2=inv.ravel()[T2];T2=T2[(T2[:,0]!=T2[:,1])&(T2[:,1]!=T2[:,2])&(T2[:,0]!=T2[:,2])];return P2[fi],N2[fi],T2
def skirt(p,n,T_,h_):                                     # the ground's edge turned down over the rock as a lip of stone, so no light shows between them
    e=np.r_[T_[:,[0,1]],T_[:,[1,2]],T_[:,[2,0]]].astype(np.int64);e=e[~np.isin(e[:,0]*len(p)+e[:,1],e[:,1]*len(p)+e[:,0])];u=np.unique(e);m=np.zeros(len(p),np.int64);m[u]=np.arange(len(u));d=p[e[:,1]]-p[e[:,0]];o=np.stack([d[:,1],-d[:,0],0*d[:,0]],1);N_=np.zeros((len(u),3))
    for k in(0,1): np.add.at(N_,m[e[:,k]],o)
    N_/=np.maximum(np.linalg.norm(N_,axis=1,keepdims=True),1e-6);q=p[u];w=len(u);a,b=m[e[:,0]],m[e[:,1]];S=[q+[0,0,.02],q+N_*.16-[0,0,.4],q+N_*.05-[0,0,h_]];T=[]
    for k in(0,1): T+=[np.c_[a+k*w,a+(k+1)*w,b+k*w],np.c_[b+k*w,a+(k+1)*w,b+(k+1)*w]]
    return np.concatenate(S),np.r_[N_*.8+[0,0,.6],N_,N_],np.concatenate(T)
RT=[cKDTree(r[0]) for r in RK]
def nrm(L,x,y,e=1.): S_=lambda u,v:LT(L,u,v);n=np.stack([-(S_(x+e,y)-S_(x-e,y))/(2*e),-(S_(x,y+e)-S_(x,y-e))/(2*e),np.ones_like(x)],1);return n/np.linalg.norm(n,axis=1,keepdims=True)
def gm(L,st):
    ax=np.arange(X0+3,X0+NX-4,st);ay=np.arange(Y0+3,Y0+NY-4,st);x,y=[q.ravel() for q in np.meshgrid(ax,ay)];p,n,Q=gridm(x,y,LT(L,x,y),nrm(L,x,y),samp(edge[L],x,y)<3,len(ax),len(ay),2.1*st);return clip(p,n,np.r_[Q[:,[0,1,2]],Q[:,[0,2,3]]],samp(edge[L],x,y)+.55)
GR=[gm(0,2.),gm(1,2.),gm(2,3.)]
def own(h):                                               # the hole's own ground on the very points the ball is played on
    F=OUTH[h['n']-1]['field'];Wd=FR[h['n']][1];L=h['L'];gx,gz=np.meshgrid(F['x0']+np.arange(F['nx'])*CELL,F['z0']+np.arange(F['nz'])*CELL);x,y=[q.ravel() for q in Wd(gx,gz)];p,n,Q=gridm(x,y,LT(L,x,y),nrm(L,x,y),samp(edge[L],x,y)<3,F['nx'],F['nz'],3.4);return clip(p,n,np.r_[Q[:,[0,2,1]],Q[:,[0,3,2]]],samp(edge[L],x,y)+.4)
def infield(h,p,m=2):
    F=OUTH[h['n']-1]['field'];a,b=FR[h['n']][0](p[:,0],p[:,1]);i=(a-F['x0'])/CELL;j=(b-F['z0'])/CELL;return (i>m)&(j>m)&(i<F['nx']-1-m)&(j<F['nz']-1-m)
gcol=lambda L,p:np.c_[lit(p)*[.72,1]+[70,0],255*np.clip(-samp(edge[L],p[:,0],p[:,1])/40,0,1),np.full(len(p),L*127)]
say('ground',[len(g[2]) for g in GR])
# ---------- plants, once ----------
def thin(P,r):
    g={};o=[]
    for i,(p,q) in enumerate(zip(P,r)):
        k=(int(p[0]//8),int(p[1]//8));ok=True
        for a in(-1,0,1):
            for b in(-1,0,1):
                for j in g.get((k[0]+a,k[1]+b),()):
                    if (P[j][0]-p[0])**2+(P[j][1]-p[1])**2<(.5*(q+r[j]))**2 and abs(P[j][2]-p[2])<8: ok=False;break
                if not ok: break
            if not ok: break
        if ok: g.setdefault(k,[]).append(i);o.append(i)
    return np.array(o,int)
crack=sd(Polygon(NE+[(578,290)]+SE[::-1]).buffer(0));clump=N(46,31,2)
def KL(L,k=('line','bold')): return cKDTree(np.concatenate([dens(h[q],6) for h in H if h['L']==L for q in k if h.get(q)]))
KD=[KL(0),KL(1)];TZ=[[t for h in H if h['L']==L for t in h['tz']] for L in(0,1)]
def intee(L,x,y,r=17,far=75,wide=.55):                    # on a tee or in its way, the tips too
    m=np.zeros(len(x),bool)
    for a,b,c_,_ in TZ[L]: dx=x-a;dy=y-b;d=np.hypot(dx,dy);w=np.arctan2(dy,dx)-c_;m|=(d<9)|((d<far)&(np.abs(np.arctan2(np.sin(w),np.cos(w)))<wide))
    return m
tree=[];shr=[];tuf=[]
for L in range(3):
    n=26000;x=rs.uniform(X0+5,X0+NX-5,n);y=rs.uniform(Y0+5,Y0+NY-5,n);e=samp(edge[L],x,y);ok=e<-2.6
    if L==0: ok&=samp(crack,x,y)>13
    if L==1: ok&=~((y<722)&(y>600)&(x>1118)&(e>-22))
    if L<2: ok&=(samp(turf[L],x,y)>8)&(KD[L].query(np.c_[x,y])[0]>17)&(samp(dR[L],x,y)>3)&~intee(L,x,y)
    c=samp(clump,x,y);ok&=(c+.5*(rs.rand(n)-.5)>(.22 if L<2 else -.05))|((e>-7)&(rs.rand(n)<.25));p=np.c_[x,y,LT(L,x,y)][ok];h_=rs.uniform(6,13,len(p));h_*=np.where(samp(edge[L],p[:,0],p[:,1])>-7,.7,1);o=thin(p,h_*.72);tree+=[(*p[i],h_[i],.55+(rs.rand()-.5)*2.2,L) for i in o]
    n=40000;x=rs.uniform(X0+5,X0+NX-5,n);y=rs.uniform(Y0+5,Y0+NY-5,n);e=samp(edge[L],x,y);ok=(e<-1.)&(samp(clump,x,y)+(rs.rand(n)-.5)>.1)
    if L<2: ok&=(samp(turf[L],x,y)>4.5)&(samp(dR[L],x,y)>1)&(KD[L].query(np.c_[x,y])[0]>9)&~intee(L,x,y,9,40,.4)
    p=np.c_[x,y,LT(L,x,y)][ok];r=rs.uniform(.6,1.7,len(p));o=thin(p,r*2.4);shr+=[(*p[i],r[i],rs.uniform(0,6.28),L) for i in o]
    if L<2:
        n=1700000;x=rs.uniform(X0+5,X0+NX-5,n);y=rs.uniform(Y0+5,Y0+NY-5,n);u=samp(turf[L],x,y);e=samp(edge[L],x,y);ok=(e<-.7)&(u>1.6)&(rs.rand(n)<np.where(u<9,.35,0)+np.where(e>-5,.3,0)+.10)&(samp(dR[L],x,y)>.2)&(samp(dT[L],x,y)>2);x,y=x[ok],y[ok];tuf.append(np.c_[x,y,LT(L,x,y)-.03,rs.uniform(.45,.95,len(x)),rs.uniform(0,6.28,len(x)),np.full(len(x),L)])
for L in range(3):                                        # pines rooted on ledges down the walls, vines over the rims
    P_,Nn_,dp,_,_=RK[L];k=np.where((Nn_[:,2]>.62)&(dp>7)&(dp<70)&(P_[:,2]>-95))[0];k=k[rs.permutation(len(k))[:9000]];p=P_[k];h_=rs.uniform(2.5,6.5,len(p));o=thin(p,h_*2.2)[:420];tree+=[(*p[i],h_[i],float(np.arctan2(Nn_[k[i],1],Nn_[k[i],0])),3) for i in o]
VN=[]
for L in range(3):
    P_,Nn_,dp,_,_=RK[L];k=np.where((np.abs(Nn_[:,2])<.35)&(dp>.8)&(dp<3.2))[0];k=k[samp(clump,P_[k,0],P_[k,1])>-.1];k=k[rs.permutation(len(k))[:1500]];k=k[cKDTree(np.array([t[:2] for z_ in TZ for t in z_])).query(P_[k,:2])[0]>15];p=P_[k];o=thin(p,np.full(len(p),2.6));q=p[o]+Nn_[k[o]]*.35;VN.append(np.c_[q[:,:2],p[o][:,2]+.45,rs.uniform(2,8.5,len(o)),np.arctan2(Nn_[k[o],0],-Nn_[k[o],1])%6.2832,np.arange(len(o))%5,lit(p[o]+Nn_[k[o]]*2)])
tree=np.array(tree);shr=np.array(shr);tuf=np.concatenate(tuf)
PLANTS=dict(tree=np.c_[tree[:,:4],tree[:,4]%6.2832,np.arange(len(tree))%3,lit(tree[:,:3]+[0,0,3])],shrub=np.c_[shr[:,:5],shr[:,5]*0,lit(shr[:,:3]+[0,0,1])],vine=np.concatenate(VN),tuft=np.c_[tuf[:,:5],np.arange(len(tuf))%4,lit(tuf[:,:3])]);say({k:len(v) for k,v in PLANTS.items()})
def pick(h,E,hd,Bl,tri):
    K=KT[h['n']];L=h['L']
    def put(nm,A):
        o=np.floor(A[:,:3].min(0)) if len(A) else np.zeros(3);q=np.stack([np.round((A[:,0]-o[0])*20),np.round((A[:,2]-o[2])*50),np.round((A[:,1]-o[1])*20),np.round(A[:,3]*1000),np.round(A[:,4]*1000),A[:,5],A[:,6]*256+A[:,7]]).astype(np.int64);assert q.min(initial=0)>=0 and q.max(initial=0)<65536,nm
        hd['props'][nm]=dict(o=Bl.add(q.astype(np.uint16)),n=len(A),p=[float(o[0]),float(o[2]),float(o[1])]);tri[nm]=len(A)
    sees=lambda A,u:seen(E,A[:,:3]+np.c_[A[:,3]*0,A[:,3]*0,A[:,3]*u],np.tile([0,0,1e-6],(len(A),1)))
    A=PLANTS['tree'];d=K.query(A[:,:2])[0];mine=np.abs(A[:,2]-LT(L,A[:,0],A[:,1]))<1;v_=(d<900)&(sees(A,.6)|((d<40)&mine));A,d,mine=A[v_],d[v_],mine[v_];nr=(d<130)&(mine|(d<60));m=np.zeros(len(A),bool);m[np.argsort(np.where(nr,d,1e9))[:min(nr.sum(),130)]]=True;put('tree',A[m]);put('far',A[~m])
    W=[[*map(lambda v:round(float(v),2),a[:4]),round(float(a[3])*.30,1),.34,.2] for a,dd,k in zip(A,d,mine) if dd<62 and k]
    A=PLANTS['shrub'];d=K.query(A[:,:2])[0];A=A[(d<150)&sees(A,1.)&(rs.rand(len(A))<np.where(d<70,1,.5))];put('shrub',A)
    A=PLANTS['vine'];d=K.query(A[:,:2])[0];put('vine',A[(d<420)&sees(A,0.)])
    A=PLANTS['tuft'];d=K.query(A[:,:2])[0];k=(d<72)&(np.abs(A[:,2]-LT(L,A[:,0],A[:,1]))<1);A=A[k];d=d[k];A=A[(d<30)|seen(E,A[:,:3]+[0,0,1.],np.tile([0,0,1e-6],(len(A),1)))];put('tuft',A[rs.permutation(len(A))[:13000]])
    return W
# ---------- water ----------
WT=[];FL=[];R4=lambda v:round(float(v),2)
def strip(L,pts,w,dz=.95):
    P_=[]
    for a,b in zip(pts[:-1],pts[1:]): n=max(2,int(np.hypot(b[0]-a[0],b[1]-a[1])/3));P_+=[tuple(A(a[:2])+(A(b[:2])-A(a[:2]))*t) for t in np.linspace(0,1,n,endpoint=False)]
    P_.append(tuple(pts[-1][:2]));z=np.minimum.accumulate(gaussian_filter(np.array([float(LT(L,*p)) for p in P_]),2,mode='nearest'))+dz;WT.append(dict(p=[[R4(a[0]),R4(a[1]),R4(q)] for a,q in zip(P_,z)],w=w));return P_,z
P_,z=strip(1,RIV[0],6.6);FL.append(dict(a=[1284,803],b=[1274,838],d=[1,.2],z0=float(z[-1]),z1=-50.5))
for i,p in enumerate(STR):
    P_,z=strip(0,p,4.6);a,b=A(P_[-1]),A(P_[-2]);u=(a-b)/np.hypot(*(a-b));n=A([-u[1],u[0]]);FL.append(dict(a=(a-n*3.6).tolist(),b=(a+n*3.6).tolist(),d=u.tolist(),z0=float(z[-1]),z1=float(LT(0,*F7(ST[i][1]+9,ST[i][3]-ST[i][4]+11))) if i<4 else -135))
P_,z=strip(0,[(1297,846),(1304,866),(1307,880)],4.8);FL.append(dict(a=[1302,881],b=[1311,879],d=[.15,1],z0=float(z[-1]),z1=-135))
# ---------- the whole place, once ----------
if not ARG or 0 in ARG:
    Bl=Blob();hd={}
    for L in(0,1): g=np.stack([enc(dF[L][::2,::2]),enc(np.minimum(dG[L],dT[L])[::2,::2]),enc(dB[L][::2,::2]),enc(dR[L][::2,::2])]);hd[f'mask{L}']=dict(o=Bl.add(g),nx=g.shape[2],ny=g.shape[1],x0=X0-1,y0=Y0-1,w=2.*g.shape[2],h=2.*g.shape[1])
    occ=np.fromfile('data/occ.u8',np.uint8).reshape(94,NY//4,NX//4);c0=np.zeros((700,700),np.float32);ii,jj=np.meshgrid(np.arange(700)*4+X0-640,np.arange(700)*4+Y0-640)     # the land's shade on the cloud, for clouds.mjs
    for z in range(94):
        hh_=(z*4-168)+112
        if hh_>=0: x=((ii+.50/.616*hh_-X0)//4).astype(int);y=((jj-.61/.616*hh_-Y0)//4).astype(int);k=(x>=0)&(y>=0)&(x<NX//4)&(y<NY//4);c0[k]=np.maximum(c0[k],occ[z][y[k],x[k]])
    cv2.imwrite('data/cshade.png',np.uint8(255*cv2.GaussianBlur(c0,(0,0),3)))
    hd['far']=[];p2,n2_,_,c2,t2=RK[2]
    for k in(0,3,8,10,13,16,20,24):
        x,y,z,r,*_=SC[k];K_=np.hypot(p2[:,0]-x,p2[:,1]-y)<r*1.75;T_,p,n,c=compact(t2[K_[t2].all(1)],p2-[x,y,z],n2_,c2.copy());c[:,0]=np.maximum(c[:,0],60);T_=simp(p,n,np.full(len(p),9.),T_,['0:far']);T_,p,n,c=compact(T_,p,n,c);hd['far'].append(chunks(Bl,'far',p,n,c,T_,1e5)[0])
    F_=[]
    for k in range(110): a=rs.uniform(0,2*np.pi);r=rs.uniform(1050,1700) if k<26 else rs.uniform(1500,5200);F_.append([int(rs.randint(0,8)),760+r*np.cos(a),-(760+r*np.sin(a)),float(rs.uniform(-70,150)),float(rs.uniform(.9,2.3)+(r>2500)*1.2),float(rs.uniform(0,6.28)),float(rs.uniform(.8,1.7))])
    hd['isles']=F_;hd['water']=WT;hd['falls']=FL;hd['pool']=dict(p=[[R4(a),R4(b)] for a,b in poolp().exterior.coords],z=float(LT(0,1296,832)+1.));hd['house']=[1148,float(LT(1,1148,1046)),-1046];hd['balloon']=[985,64,-905]
    hd['greens']=[[h['pin'][0],float(LT(h['L'],*h['pin'])),-h['pin'][1]] for h in H];open(AS+'land.bin','wb').write(pack(hd,Bl));say('land.bin',os.path.getsize(AS+'land.bin')//1000,'kB')
BD=json.load(open('data/bodies.json')) if ARG and os.path.exists('data/bodies.json') else [[] for _ in H]
for h in H:
    n=h['n'];L=h['L']
    if ARG and n not in ARG: continue
    Bl=Blob();hd=dict(n=n,L=L,mesh=[]);E=eyes(h);K=KT[n];tri={}
    D=K.query(P[:,:2])[0];see=seen(E,P,Nn);see|=(D<60)&(np.abs(P[:,2]-LT(L,P[:,0],P[:,1]))<30);T_=t[see[t].any(1)];T_,p,nn,c,d=compact(T_,P,Nn,C,D);T_=simp(p,nn,d,T_,['0:.13','30:.5','70:1.3','140:2.4','280:4','600:8']);T_,p,nn,c=compact(T_,p,nn,c);p=np.round(p/.04)*.04-np.c_[p[:,:2]*0,.14*((nn[:,2]>.6)&(c[:,2]>200))];nn=np.round(nn*31)/31.75;tri['rock']=len(T_);hd['mesh']+=chunks(Bl,'rock',p,nn,c,T_)
    lip=[];p,nn,T_=own(h);T_,p,nn=compact(T_,p,nn);see=seen(E,p+[0,0,1.2],nn);see|=K.query(p[:,:2])[0]<60;T_=T_[see[T_].any(1)];T_,p,nn=compact(T_,p,nn);T_=simp(p,nn,K.query(p[:,:2])[0],T_,['0:.025','60:.15']);T_,p,nn=compact(T_,p,nn);tri['own']=len(T_);lip.append((L,*skirt(p,nn,T_,2.)));hd['mesh']+=chunks(Bl,'ground',p,nn,gcol(L,p),T_,600.)
    for q,(p,nn,T_) in enumerate(GR):
        see=seen(E,p+[0,0,1.2],nn)
        if q==L: T_=T_[~infield(h,p)[T_].all(1)]
        T_=T_[see[T_].any(1)]
        if not len(T_): continue
        T_,p,nn=compact(T_,p,nn);T_=simp(p,nn,K.query(p[:,:2])[0],T_,['0:.3','140:1','400:3']);T_,p,nn=compact(T_,p,nn);d=K.query(p[:,:2])[0];T2=T_[(d<330)[T_].all(1)&~(infield(h,p)[T_].all(1)&(q==L))];len(T2) and lip.append((q,*skirt(p,nn,T2,2.)));c=gcol(q,p);p=p-np.c_[p[:,:2]*0,np.where(infield(h,p,0),.12,0) if q==L else p[:,0]*0];tri['ground'+str(q)]=len(T_);hd['mesh']+=chunks(Bl,'ground',p,nn,c,T_,600.)
    for q,p,nn,T_ in lip: c=RK[q][3][RT[q].query(p)[1]].copy();c[:,2]=np.minimum(c[:,2],40);k=(samp(edge[q],p[:,0],p[:,1])>-1.2)[T_].all(1);T_,p,nn,c=compact(T_[k],p,nn,c);tri['lip']=tri.get('lip',0)+len(T_);len(T_) and hd['mesh'].extend(chunks(Bl,'rock',p,nn,c,T_,1000.))
    Q=np.concatenate([dens(l_,20) for l_ in LN(h)]+[np.array([t_[:2] for t_ in h['tees']])]);x0,y0=np.floor(Q.min(0)-56);x1,y1=np.ceil(Q.max(0)+56);MX,MY=np.meshgrid(np.arange(x0,x1,.5)+.25,np.arange(y0,y1,.5)+.25)
    M_=np.stack([enc(samp(dF[L],MX,MY)),enc(np.minimum(samp(dG[L],MX,MY),samp(dT[L],MX,MY))),enc(samp(dB[L],MX,MY)),enc(samp(dR[L],MX,MY))]);hd['mask']=dict(o=Bl.add(M_),nx=MX.shape[1],ny=MX.shape[0],x0=float(x0),y0=float(y0),w=float(x1-x0),h=float(y1-y0))
    hd['props']={};BD[n-1]=pick(h,E,hd,Bl,tri);open(AS+f'hole-{n}.bin','wb').write(pack(hd,Bl));say('hole',n,tri,'kB',os.path.getsize(AS+f'hole-{n}.bin')//1000)
json.dump(BD,open('data/bodies.json','w'));subprocess.run(['python3','module.py'],check=True,stdout=subprocess.DEVNULL);say('module again, with its pines')
