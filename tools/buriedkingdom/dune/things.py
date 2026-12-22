# ruins, statues, palms, camp: everything that stands on the land. Writes data/tris.npz and data/solids.json (what the ball can hit)
import numpy as np,json
from skimage.measure import marching_cubes
from spec import *
QQ=q
m=json.load(open('data/meta.json'));x0,y0,R,w,h=m['near'];Z=np.memmap('data/Z.f32',np.float32,'r',shape=(h,w));KIND=np.memmap('data/kind.u8',np.uint8,'r',shape=(h,w));MASK=np.memmap('data/mask.i16',np.int16,'r',shape=(h,w,4))
z_=lambda x,y:float(Z[int(np.clip(round((y-y0)/R),0,h-1)),int(np.clip(round((x-x0)/R),0,w-1))])
kd=lambda x,y:int(KIND[int(np.clip(round((y-y0)/R),0,h-1)),int(np.clip(round((x-x0)/R),0,w-1))])
mk=lambda x,y:MASK[int(np.clip(round((y-y0)/R),0,h-1)),int(np.clip(round((x-x0)/R),0,w-1))]/100.
P=[];N=[];C=[];M=[];SOL=dict(cyl=[],box=[])
rng=np.random.default_rng(5);PR={k:[] for k in('palm','tuft','bush','rock','block','flag')}   # things drawn many times: [x, y, z, turn, size, size 2, kind, chance]
def add(p,f,mat,col,nrm=None):
    p=np.asarray(p,np.float32);f=np.asarray(f);t=p[f]
    if nrm is None: n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;n=np.repeat(n[:,None],3,1)
    else: n=np.asarray(nrm,np.float32)[f]
    c=np.asarray(col,np.float32);c=np.broadcast_to(c,(len(f),3))
    P.append(t.astype(np.float32));N.append(n.astype(np.float32));C.append(c.copy());M.append(np.full(len(f),mat,np.uint8))
def frame(o,u): u=np.array(u,float);u/=np.hypot(*u);return np.array(o,float),u,np.array([-u[1],u[0]])
def tapered(o,u,L0,W0,L1,W1,za,zb,mat,col,sh=(0,0)):
    o,u,n=frame(o,u);p=[]
    for z,L,W,q in((za,L0,W0,(0,0)),(zb,L1,W1,sh)):
        for a,b in((-1,-1),(1,-1),(1,1),(-1,1)): xy=o+u*(a*L/2+q[0])+n*(b*W/2+q[1]);p.append([*xy,z])
    f=[[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7],[4,5,6],[4,6,7],[0,2,1],[0,3,2]];add(p,f,mat,col)
def box(o,u,L,W,za,zb,mat,col): tapered(o,u,L,W,L,W,za,zb,mat,col)
def lathe(o,prof,mat,col,n=18,ripple=0,k=8,top=True):
    a=np.linspace(0,2*np.pi,n,endpoint=False);p=[];nr=[]
    for i,(r,z) in enumerate(prof):
        rr=r*(1+ripple*np.abs(np.cos(a*k/2)));p+=[[o[0]+rr[j]*np.cos(a[j]),o[1]+rr[j]*np.sin(a[j]),z] for j in range(n)]
        d=prof[min(i+1,len(prof)-1)],prof[max(i-1,0)];dr,dz=d[0][0]-d[1][0],d[0][1]-d[1][1];l=np.hypot(dr,dz)+1e-9;nr+=[[dz/l*np.cos(t),dz/l*np.sin(t),-dr/l] for t in a]
    f=[]
    for i in range(len(prof)-1):
        for j in range(n): q=(j+1)%n;A,B,D,E=i*n+j,i*n+q,(i+1)*n+j,(i+1)*n+q;f+=[[A,B,E],[A,E,D]]
    add(p,f,mat,col,nr)
    if top: b=len(p)-n;c=len(p);p.append([o[0],o[1],prof[-1][1]+.02]);add(p[b:],[[j,(j+1)%n,n] for j in range(n)],mat,col)
LS=(.90,.77,.57);WH=(.97,.93,.84)
# ---- 1: the hall
g=5.0
def column(xy,H,r,brk=1.,cap=True):
    z=z_(*xy)-.3;rows=[(r*1.45,z),(r*1.45,z+.9),(r*.92,z+1.0),(r*1.06,z+3.2),(r*1.0,z+H*.45),(r*.90,z+H*.74),(r*.94,z+H*.76)]
    if brk<1: 
        H2=H*brk;pr=[q for q in rows if q[1]<z+H2]+[(r*.96,z+H2)];lathe(xy,pr,4,LS,20);SOL['cyl'].append([*xy,r,z+H2]);return
    if cap: rows+=[(r*.98,z+H*.78),(r*1.18,z+H*.84),(r*1.62,z+H*.905),(r*1.86,z+H*.93),(r*1.80,z+H*.94)]
    lathe(xy,rows,4,LS,22);box(xy,A1,r*1.9,r*1.9,z+H*.94,z+H,4,LS);SOL['cyl'].append([*xy,r*1.1,z+H])
sN=np.arange(46,190,14.)
for t,H,r in((21.5,30,2.7),(-21.5,30,2.7),(35,21,1.9),(-35,21,1.9)):
    st=[]
    for i,s in enumerate(sN):
        b={(21.5,3):.55,(-21.5,7):.42,(35,2):.6,(35,5):.35,(-35,1):.3,(-35,4):.7,(-35,8):.5,(35,9):.45,(-21.5,1):.8}.get((t,i),1.);column(a1(s,t),H,r,b);st.append(b)
    for i in range(len(sN)-1):
        if st[i]==1 and st[i+1]==1: s=(sN[i]+sN[i+1])/2;zz=z_(*a1(sN[i],t))-.3+H;box(a1(s,t),A1,14.2,r*1.5,zz,zz+2.6*(H/30),5 if H>25 else 4,LS)
for s,t,L,a in((66,-29,7,.6),(142,27.5,8,.2),(104,28.5,5,1.2)):   # fallen drums
    o=np.array(a1(s,t));u=np.array([np.cos(a),np.sin(a)]);z=z_(*o)+1.7
    for k in range(3): 
        q=o+u*(k*L*.62);n=16;an=np.linspace(0,2*np.pi,n,endpoint=False);nn=np.array([-u[1],u[0]]);p=[[*(q+u*e*L*.28+nn*2.0*np.cos(x)),z+2.0*np.sin(x)-.25*k] for e in(-1,1) for x in an]+[[*(q-u*L*.28),z],[*(q+u*L*.28),z]];f=[]
        for j in range(n): i2=(j+1)%n;f+=[[j,i2,n+i2],[j,n+i2,n+j],[2*n,i2,j],[2*n+1,n+j,n+i2]]
        add(p,f,4,LS)
def pylon(c,u,wid,dep,H,z,brk=0,mat=5):
    tapered(c,u,wid,dep,wid*.86,dep*.62,z,z+H*(1-brk),mat,LS)
    if not brk: tapered(c,u,wid*.87,dep*.64,wid*.95,dep*.95,z+H,z+H+1.6,4,LS);tapered(c,u,wid*.95,dep*.95,wid*.95,dep*.95,z+H+1.6,z+H+2.2,4,LS)
    SOL['box'].append([*c,float(np.arctan2(u[1],u[0])),wid,dep,z+H])
pylon(a1(203,28),N1,42,11,36,4.5);pylon(a1(203,-28),N1,42,11,36,4.5)
box(a1(203,0),N1,15,7,22,28,5,LS);box(a1(203,7.2),N1,3,8,4.5,23,4,LS);box(a1(203,-7.2),N1,3,8,4.5,23,4,LS)
# ---- statues from solid shapes
def sdbox(p,c,b,r=0.): q=np.abs(p-np.array(c))-np.array(b)+r;return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def sdell(p,c,r): q=(p-np.array(c))/np.array(r);k=np.linalg.norm(q,axis=-1);return (k-1)*min(r)
def sdcap(p,a,b,r,r2=None): a,b=np.array(a,float),np.array(b,float);pa=p-a;ba=b-a;t=np.clip((pa@ba)/(ba@ba),0,1);return np.linalg.norm(pa-t[...,None]*ba,axis=-1)-(r+(r2-r)*t if r2 else r)
sm=lambda a,b,k:np.minimum(a,b)-np.maximum(k-np.abs(a-b),0)**2/(4*k)
def head(p,c,s,crown=False):
    """a king's head in its headcloth, looking along +x; c = middle of the face, s = half height"""
    q=(p-np.array(c))/s;x,y,z=q[...,0],q[...,1],q[...,2]
    f=sdell(q,(0,0,0),(.72,.60,.92));f=sm(f,sdell(q,(.30,0,-.62),(.42,.36,.32)),.18)
    f=sm(f,sdcap(q,(.66,0,.24),(.80,0,-.08),.055,.085),.06);f=sm(f,sdcap(q,(.74,-.10,-.09),(.74,.10,-.09),.055),.04);f=sm(f,sdcap(q,(.60,.12,.34),(.52,.46,.30),.055),.09);f=sm(f,sdcap(q,(.60,-.12,.34),(.52,-.46,.30),.055),.09)
    for e in(-1,1): f=np.maximum(f,-sdell(q,(.72,.27*e,.17),(.20,.20,.11)));f=np.minimum(f,sdell(q,(.565,.27*e,.165),(.11,.15,.06)));f=np.minimum(f,sdell(q,(.10,.70*e,.05),(.14,.12,.27)))
    f=sm(f,sdell(q,(.68,0,-.33),(.13,.23,.05)),.03);f=np.maximum(f,-sdbox(q,(.80,0,-.385),(.07,.22,.012)));f=sm(f,sdell(q,(.67,0,-.44),(.12,.18,.05)),.03);f=sm(f,sdell(q,(.52,0,-.70),(.20,.20,.13)),.08)
    # the headcloth: over the brow, flaring to the shoulders, with pleats
    wd=np.interp(z,[-1.75,-1.2,-.60,.15,.70,1.02],[1.10,1.42,1.36,1.02,.78,.34]);fx=np.interp(z,[-1.75,-1.0,-.3,.45,.60,1.05],[.40,.22,.02,.22,.55,.05]);pl=.020*np.cos(z*40)
    cl=np.maximum(np.maximum(np.abs(y)-wd-pl,x-fx-pl),np.maximum(-x-.85+.25*np.maximum(z,0),np.maximum(z-1.05,-1.75-z)))*.8
    inner=np.maximum(np.maximum(np.abs(y)-.62,z-.60),-z-1.0);cl=np.maximum(cl,-np.maximum(inner,-.05-x))
    f=np.minimum(f,cl);f=np.minimum(f,sdbox(q,(.52,0,.64),(.06,.66,.055),.03));f=np.minimum(f,sdcap(q,(.60,0,.62),(.66,0,.82),.055,.045))
    if crown: f=sm(f,sdcap(q,(-.1,0,1.0),(-.18,0,2.0),.55,.34),.1);f=np.minimum(f,sdell(q,(-.20,0,2.2),(.24,.24,.26)));f=np.minimum(f,sdcap(q,(.5,0,-1.0),(.62,0,-1.75),.11,.14))
    return f*s
def mesh(fn,lo,hi,st,o,u,zb,mat,col,tris=4000):
    ax=[np.arange(lo[i],hi[i]+st,st,np.float32) for i in range(3)];V=np.empty([len(a) for a in ax],np.float32)
    for i0 in range(0,len(ax[0]),16): p=np.stack(np.meshgrid(ax[0][i0:i0+16],ax[1],ax[2],indexing='ij'),-1);V[i0:i0+16]=fn(p)
    v,f,n,_=marching_cubes(V,0.,spacing=(st,)*3);v+=np.array(lo);o,u,nn=frame(o,u)
    g=lambda q:np.stack([q[:,0]*u[0]+q[:,1]*nn[0],q[:,0]*u[1]+q[:,1]*nn[1],q[:,2]],1)
    import fast_simplification as FS;from scipy.spatial import cKDTree
    v2,f2=FS.simplify(v.astype(np.float32),f.astype(np.int32),target_count=tris);n2=n[cKDTree(v).query(v2)[1]]
    p=g(v2);p[:,:2]+=o;p[:,2]+=zb;add(p,f2,mat,col,g(n2));print('statue',len(f),'->',len(f2),flush=True)
def sphinx(p):
    x,y,z=p[...,0],p[...,1],p[...,2]
    f=sdbox(p,(-52,0,9),(50,13.5,10.5),6);f=sm(f,sdell(p,(-88,9,8),(17,8,11)),4);f=sm(f,sdell(p,(-88,-9,8),(17,8,11)),4);f=sm(f,sdell(p,(-14,0,14),(16,13.5,12)),5)
    f=sm(f,sdbox(p,(-1.5,0,9.5),(4.5,11.5,9.5),4),4)
    for e in(-1,1): f=sm(f,sdbox(p,(27,24.5*e,3.6),(33,5.6,4.4),2.2),2.5);f=sm(f,sdbox(p,(-6,20*e,6),(10,8,6.5),4),4);[None for _ in(0,)];f=sm(f,sdell(p,(57,24.5*e,4.0),(6,6.6,4.6)),1.5)
    f=sm(f,sdcap(p,(-8,0,20),(-6,0,30),9,7.6),4)
    # wind has eaten the body along its beds
    w_=z+1.1*np.sin(x*.11)+.6*np.sin(y*.19+x*.05);bed=.55*np.sin(w_*1.75+1.2*np.sin(w_*.6))+.30*np.sin(w_*4.1+1.3)+.6*np.sin(x*.29+2*np.sin(y*.2))*np.sin(w_*.8)
    f=f+np.where(z<26,.62*bed,.10*bed)
    return np.maximum(f,z-29) if not HEAD else np.maximum(head(p,(-3.0,0,36.0),9.0)+.06*np.sin(w_*2.6),22-z)
HEAD=0
mesh(sphinx,(-108,-34,-3),(66,34,49),.55,s7(30,0),-D7,10.0,2,(.94,.88,.78),12000)
HEAD=1;mesh(sphinx,(-15,-16,20),(9,16,50),.2,s7(30,0),-D7,10.0,4,(.86,.70,.50),15000)
for e in(-1,1): SOL['box'].append([*s7(3,24.5*e),float(np.arctan2(D7[1],D7[0])),68,12,19.])
SOL['box'].append([*s7(82,0),float(np.arctan2(D7[1],D7[0])),104,28,31.]);SOL['cyl'].append([*s7(33,0),9.,56.])
box(s7(24,0),D7,1.6,5.2,10.6,17.5,4,(.62,.40,.34))      # the stela between its paws
def colossus(p):
    f=sdbox(p,(-2,0,1.0),(9,6.6,1.2),.2);f=np.minimum(f,sdbox(p,(-5.5,0,6),(4.6,6.0,5.0),.5));f=np.minimum(f,sdbox(p,(-9.0,0,12),(1.6,5.2,11),.4))
    for e in(-1,1):
        f=np.minimum(f,sdcap(p,(3.4,2.6*e,2.6),(3.0,2.6*e,10.2),1.75,2.1));f=np.minimum(f,sdell(p,(5.4,2.6*e,2.8),(3.1,1.6,1.1)));f=sm(f,sdcap(p,(2.6,2.6*e,11.2),(-4,2.9*e,11.6),2.2,2.5),1.);f=sm(f,sdcap(p,(-4.6,5.4*e,21.0),(-4.0,5.6*e,14.6),1.75,1.5),1.2);f=sm(f,sdcap(p,(-4.0,5.5*e,14.4),(1.6,3.2*e,13.7),1.45,1.15),.8)
    f=sm(f,sdbox(p,(-5.0,0,17.4),(2.4,3.7+0*0,5.6),1.8),1.4);f=sm(f,sdbox(p,(-4.7,0,21.0),(2.4,5.6,2.0),1.8),1.2);f=np.minimum(f,sdbox(p,(-1,0,11.6),(4.2,3.1,1.6),.5))
    z=p[...,2];return np.maximum(f,z-24.4) if not HEAD else np.maximum(head(p,(-3.9,0,26.6),3.15,True),21.0-z)
HEAD=0
# ---- 9: the temple front, cut from the cliff
zb=z_(*t9(200,0));fc=np.array(t9(214,0))
for a,b in((-54,-9),(9,54)):   # the front in two leaves either side of the door
    c=t9(216.5,(a+b)/2);tapered(c,R9,b-a,10,(b-a)*.985,6.0,zb-1,zb+45,5,(.86,.80,.70),sh=(-(1 if a<0 else -1)*0,-0))
box(t9(217,0),R9,18.4,8,zb+23,zb+45,5,(.86,.80,.70));tapered(t9(216.8,0),R9,107,7.5,110,12,zb+45,zb+48.4,4,WH);box(t9(216.8,0),R9,110,12,zb+48.4,zb+50,4,WH)
box(t9(215.4,0),R9,16,.6,zb-1,zb+21.5,0,(.02,.017,.013));box(t9(212.6,8.4),R9,2.4,5,zb-1,zb+21,4,WH);box(t9(212.6,-8.4),R9,2.4,5,zb-1,zb+21,4,WH);tapered(t9(212.4,0),R9,21,5.4,23,7.4,zb+20,zb+23.4,4,WH)
SOL['box'].append([*t9(216,0),float(np.arctan2(R9[1],R9[0])),110,12,zb+50])
for t in(-42,-22,22,42):
    for HEAD in(0,1): mesh(colossus,(-11.5,-7.8,-.5+20*HEAD),(9.5-9*HEAD,7.8,36.5),.34-.23*HEAD,t9(203.5,t),-D9,z_(*t9(203,t))-.4,4,(.84,.76,.63),4000+1500*HEAD)
    SOL['box'].append([*t9(205,t),float(np.arctan2(D9[1],D9[0])),20,14,zb+32])
# doors of rock tombs in the wadi and court walls
# ---- the unfinished obelisk, still lying in its bench
def obel(o,u,L,W,z,col):
    o,u,n=frame(o,u);p=[]
    for s,wd,zz in((-L/2,W,z),(L/2-W*1.1,W*.62,z),(L/2,.05,z)):
        k=wd/2;p+=[[*(o+u*s-n*k),zz],[*(o+u*s+n*k),zz],[*(o+u*s+n*k),zz+wd if wd>.1 else zz+W*.3],[*(o+u*s-n*k),zz+wd if wd>.1 else zz+W*.3]]
    f=[]
    for i in(0,4): 
        for j in range(4): a,b=i+j,i+(j+1)%4;f+=[[a,b,b+4],[a,b+4,a+4]]
    f+=[[0,2,1],[0,3,2]];add(p,f,4,col);SOL['box'].append([*o,float(np.arctan2(u[1],u[0])),L,W,z+W*.8])
obel(QQ(276,60),U5,40,5.2,z_(*QQ(276,60))-.5,(.82,.56,.46))
# blocks left about: quarry, pyramid, temple
def blk(x,y,L,W,H,a,mat=4,col=LS,sink=.25): z=z_(x,y)-sink*H;PR['block'].append([x,y,z,a%6.283,L,H,0 if col is LS else 1 if col is WH else 2,rng.random()]);return
def clear(x,y,r=3): return mk(x,y).max()<-r
for i in range(150):
    s,t=rng.uniform(80,410),rng.uniform(-85,90);x,y=QQ(s,t)
    if kd(x,y) in(4,0) and clear(x,y,2) and mk(x,y)[3]<-13 and z_(x,y)<40: L=rng.uniform(1.0,2.9);blk(x,y,L,L*rng.uniform(.5,.9),rng.uniform(.9,2.1),np.arctan2(U5[1],U5[0])+rng.choice([0,1.57])+rng.normal(0,.25),4,WH)
for i in range(150):
    x,y=rng.uniform(549,651),rng.uniform(989,1091)
    if np.maximum(abs(x-577),abs(y-1032))>25 and clear(x,y,4): 
        n=rng.integers(1,3);L=rng.uniform(1.6,2.8);blk(x,y,L,L*.8,1.45*n,rng.choice([0,1.57])+rng.normal(0,.05),4,LS,.02)
for i in range(330):
    side=rng.integers(4);r=rng.uniform(82,112);k=rng.uniform(-110,110);x,y=600+[r,-r,k,k][side],1040+[k,k,r,-r][side]
    if kd(x,y)==0 and clear(x,y,4): L=rng.uniform(1.,2.6);blk(x,y,L,L*.75,L*.6,rng.uniform(0,3),4,LS,.4)
for i in range(240):
    s,t=rng.uniform(20,230),rng.uniform(-60,60);x,y=a1(s,t)
    if clear(x,y,3) and (abs(t)>25 or s>170): L=rng.uniform(.8,2.6);blk(x,y,L,L*.7,L*.55,rng.uniform(0,3),4,LS,.35)
# ---- boulders at the feet of walls
def rock(x,y,r,col=WH):
    PR['rock'].append([x,y,z_(x,y)-.12*r,rng.uniform(0,6.28),r*2,r*1.5,rng.integers(3),rng.random()]);return
    n=9;V=[];rr=rng.normal(size=(26,3));rr/=np.linalg.norm(rr,axis=1,keepdims=True);from_=rr*np.array([1,.8,.62])*(.8+.35*rng.random((26,1)))
    from scipy.spatial import ConvexHull
    H=ConvexHull(from_);p=from_*r;p=p+[x,y,z_(x,y)+r*.18];f=H.simplices.copy();c=p.mean(0);t=p[f];nn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);bad=((t.mean(1)-c)*nn).sum(1)<0;f[bad]=f[bad][:,::-1];add(p,f,2,col)
c=0
for i in range(26000):
    x,y=rng.uniform(1000,1960),rng.uniform(-150,1000);k=kd(x,y)
    if k not in(0,1): continue
    z=z_(x,y);hi=max(z_(x+9,y),z_(x-9,y),z_(x,y+9),z_(x,y-9));sl=np.hypot(z_(x+1,y)-z_(x-1,y),z_(x,y+1)-z_(x,y-1))/2
    if hi-z>6 and sl<.8 and clear(x,y,2.2) and mk(x,y)[3]<-5: rock(x,y,min(3.6,.35+rng.exponential(.75)));c+=1
    if c>1500: break
print('rocks',c)
# ---- palms, halfa grass, tamarisk
def frond(o,a,L,up,dr,col):
    n=9;s=np.linspace(0,1,n);d=np.array([np.cos(a),np.sin(a)]);r=L*(s-.12*s**2);z=o[2]+L*(up*s-dr*s**2.1);px=np.c_[o[0]+d[0]*r,o[1]+d[1]*r,z];sd=np.array([-d[1],d[0],0]);p=[];f=[]
    for i in range(1,n):
        for k in range(2):
            b=px[i-1]+(px[i]-px[i-1])*(k*.5+.25);l=L*.24*np.sin(np.pi*min(.97,(i+k*.5)/n*.86+.12))**.7;t=(px[i]-px[i-1]);t=t/np.linalg.norm(t)
            for e in(-1,1): q=b+sd*e*l*.80+t*l*.55+np.array([0,0,-l*.42+.1*rng.normal()]);m_=len(p);p+=[b-t*.085*L*.45,b+t*.085*L*.45,q];f.append([m_,m_+1,m_+2])
    add(p,f,3,np.array(col)*rng.uniform(.8,1.2))
def palm(x,y,H):
    PR['palm'].append([x,y,z_(x,y)-.3,rng.uniform(0,6.28),H,rng.uniform(.85,1.12),rng.integers(3),rng.random()]);return
    z=z_(x,y);ln=rng.normal(0,.10,2)*H;k=7;pr=[];n=7;a=np.linspace(0,2*np.pi,n,endpoint=False);p=[];f=[]
    for i in range(k): s=i/(k-1);c=np.array([x,y])+ln*s**1.8;r=.34*(1.25-.45*s)*(1.12 if i%2 else 1);p+=[[c[0]+r*np.cos(t),c[1]+r*np.sin(t),z-.3+(H+.3)*s] for t in a]
    for i in range(k-1):
        for j in range(n): q_=(j+1)%n;f+=[[i*n+j,i*n+q_,(i+1)*n+q_],[i*n+j,(i+1)*n+q_,(i+1)*n+j]]
    add(p,f,0,(.27,.19,.12));o=[x+ln[0],y+ln[1],z+H]
    for i in range(24): u=i/24;frond(o,i*2.4+rng.normal(0,.15),rng.uniform(3.6,4.6),mixu(1.15,.05,u),mixu(.85,1.15,u),(.115,.175,.05) if u<.85 else (.30,.22,.10))
mixu=lambda a,b,t:a+(b-a)*t
SOL['palm']=[];pc=0
grove=[(150,470,26),(178,612,30),(150,740,34),(222,742,24),(200,430,16),(385,715,22),(300,772,20),(128,140,30),(170,70,26),(140,900,34),(150,1050,34),(130,-90,30),(560,700,17),(480,712,15),(420,560,12)]
for gx,gy,r in grove:
    for i in range(int(r*.62)):
        x,y=gx+rng.normal(0,r*.55),gy+rng.normal(0,r*.7)
        if z_(x,y)>3 and clear(x,y,6.5) and kd(x,y)in(0,3): palm(x,y,rng.uniform(7,14));SOL['palm'].append([x,y]);pc+=1
print('palms',pc)
def tuft(x,y,s,col):
    PR['tuft'].append([x,y,z_(x,y)-.03,rng.uniform(0,6.28),s*1.5,s,0 if col[0]>.3 else 1,rng.random()]);return
    z=z_(x,y);k=rng.integers(9,15);a=rng.uniform(0,6.28,k);t=rng.uniform(.15,.75,k);p=[];f=[]
    for i in range(k): d=np.array([np.cos(a[i]),np.sin(a[i])]);b=np.array([x,y])+d*.10*s;w_=np.array([-d[1],d[0]])*.035*s;e=b+d*t[i]*s*.75;m_=len(p);p+=[[*(b-w_),z-.02],[*(b+w_),z-.02],[*e,z+s*(1-.45*t[i])]];f.append([m_,m_+1,m_+2])
    add(p,f,3,np.array(col)*rng.uniform(.75,1.25))
tc=0;ys,xs=np.nonzero((MASK[::4,::4].max(-1)<-120)&(MASK[::4,::4].max(-1)>-1100)&np.isin(KIND[::4,::4],[0,1]));o=rng.permutation(len(xs))
for i in o[:26000]:
    x,y=x0+xs[i]*4*R+rng.uniform(-1,1),y0+ys[i]*4*R+rng.uniform(-1,1);d=-mk(x,y).max()
    if d<1.2 or rng.random()>np.exp(-(d-1.2)/3.6) or mk(x,y)[3]>-4: continue
    tuft(x,y,rng.uniform(.35,.95),(.36,.33,.13) if rng.random()<.62 else (.20,.25,.08));tc+=1
print('tufts',tc)
def bush(x,y,s,col):
    PR['bush'].append([x,y,z_(x,y)-.1,rng.uniform(0,6.28),s*1.9,s*1.25,rng.integers(4),rng.random()]);return
    z=z_(x,y);k=int(150*s**.5);d=rng.normal(size=(k,3));d/=np.linalg.norm(d,axis=1,keepdims=True);d[:,2]=np.abs(d[:,2]);c=np.array([x,y,z])+d*np.array([1,1,.8])*s*(.45+.55*rng.random((k,1)));e=rng.normal(size=(k,3))*.17*s**.7;g=rng.normal(size=(k,3))*.17*s**.7;p=np.concatenate([c-e,c+e,c+g*1.5]);add(p,np.c_[np.arange(k),np.arange(k)+k,np.arange(k)+2*k],3,np.array(col)*rng.uniform(.8,1.2,(k,1)))
bc=0
for i in range(5000):
    r_=rng.random();x,y=(rng.uniform(1100,1860),rng.uniform(-150,700)) if r_<.7 else (rng.uniform(110,330),rng.uniform(-150,1150));z=z_(x,y)
    if kd(x,y)==0 and clear(x,y,5) and (z<14 or 24<z<36 and x>1380) and mk(x,y)[3]<-8 and not (abs((x-G7[0])*R7[0]+(y-G7[1])*R7[1])<34 and x<1190): bush(x,y,rng.uniform(.7,2.0),(.17,.22,.085));bc+=1
    if bc>210: break
print('bushes',bc)
# ---- the river: two feluccas, a mud-brick village, reeds
def boat(x,y,a,s=1.):
    u=np.array([np.cos(a),np.sin(a)]);n=np.array([-u[1],u[0]]);b=np.array([x,y]);sx=np.linspace(-1,1,13);p=[];f=[]
    for q_ in sx: w_=2.0*(1-abs(q_)**2.6)+.05;zt=.9+1.3*abs(q_)**3;p+=[[*(b+u*q_*7.5*s-n*w_),zt],[*(b+u*q_*7.5*s),-.5],[*(b+u*q_*7.5*s+n*w_),zt]]
    for i in range(12): 
        for j in(0,1): A=i*3+j;f+=[[A,A+1,A+4],[A,A+4,A+3]]
        A=i*3;f+=[[A,A+3,A+5],[A,A+5,A+2]]
    add(p,f,0,(.42,.36,.28));m0=b+u*1.5;box(m0,u,.25,.25,0,7.5,0,(.3,.2,.12));A=np.array([*(m0-u*4.6),1.6]);B=np.array([*(m0+u*5.4+n*.6),1.9]);T=np.array([*(m0-u*2.2+n*.3),16.]);k=9;p=[];f=[]
    for i in range(k+1):
        for j in range(k+1-i): l=i/k,j/k;q_=T*l[0]+B*l[1]+A*(1-l[0]-l[1]);bel=1.9*27*l[0]*l[1]*(1-l[0]-l[1]);q_[:2]+=n*bel;p.append(q_)
    idx={};c_=0
    for i in range(k+1):
        for j in range(k+1-i): idx[i,j]=c_;c_+=1
    for i in range(k):
        for j in range(k-i):
            f.append([idx[i,j],idx[i,j+1],idx[i+1,j]])
            if j<k-i-1: f.append([idx[i,j+1],idx[i+1,j+1],idx[i+1,j]])
    add(p,f,6,(.93,.89,.80))
boat(40,470,1.9);boat(-20,250,1.2);boat(55,690,1.7);boat(25,130,2.0)
MB=(.60,.44,.29)
for gx,gy,n in((205,835,16),(195,25,14)):
    for i in range(n): x,y=gx+rng.normal(0,24),gy+rng.normal(0,20);a=rng.choice([0,1.57])+.12;L,W=rng.uniform(5,10),rng.uniform(5,8);z=z_(x,y);H=rng.uniform(3,5.5);box((x,y),(np.cos(a),np.sin(a)),L,W,z-1,z+H,4,MB);box((x+.8,y),(np.cos(a),np.sin(a)),L*.45,W*.5,z+H,z+H+rng.uniform(.5,2.4),4,MB)
# ---- the expedition camp, on the court's right-hand side
def tent(o,u,L,W,H,col=(.86,.80,.66)):
    z=z_(*o);o_,u_,n=frame(o,u);p=[]
    for e in(-1,1): p+=[[*(o_+u_*e*L/2-n*W/2),z],[*(o_+u_*e*L/2-n*W*.47),z+H*.34],[*(o_+u_*e*L/2),z+H],[*(o_+u_*e*L/2+n*W*.47),z+H*.34],[*(o_+u_*e*L/2+n*W/2),z]]
    f=[];
    for i in range(4): f+=[[i,i+1,i+6],[i,i+6,i+5]]
    for b in(0,5): f+=[[b,b+1,b+2],[b,b+2,b+4],[b+2,b+3,b+4]]
    add(p,f,6,col)
for s,t,a in((150,44,0),(160,47,0),(171,49,.1),(141,39,-.15)): tent(t9(s,t),R9*np.cos(a)+D9*np.sin(a),8.5,5.4,4.1)
z=z_(*t9(184,46));o=np.array(t9(184,45))
for a in(-5,0,5):
    for b in(-3,3): box(o+D9*a+R9*b,D9,.15,.15,z,z+3.4,0,(.3,.2,.12))
tapered(o,D9,11.5,7.5,11,7,z+3.4,z+3.6,6,(.88,.82,.68))
for i in range(16): x,y=np.array(t9(rng.uniform(140,190),rng.uniform(36,42)));blk(x,y,1.3,.9,.8,rng.uniform(0,3),0,(.42,.29,.16),0)
# ---- flags and tee markers
P=np.concatenate(P);N=np.concatenate(N);C=np.concatenate(C);M=np.concatenate(M);print('triangles',len(P))
np.savez('data/tris.npz',P=P.reshape(-1,9),N=N.reshape(-1,9),C=C,M=M);json.dump(SOL,open('data/solids.json','w'),default=float);json.dump(PR,open('data/props.json','w'),default=float);print({k:len(v) for k,v in PR.items()})
