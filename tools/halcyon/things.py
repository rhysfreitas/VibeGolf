# everything that stands on the ring near the course. Writes data/tris.npz (unbent) and data/solids.json (what the ball can hit)
import numpy as np,json
from shapely.geometry import Polygon,LineString,Point
from shapely.ops import unary_union
from shapely.prepared import prep
from spec import *
m=json.load(open('data/meta.json'));x0,y0,R,w,h=m['near'];Z=np.memmap('data/Z.f32',np.float32,'r',shape=(h,w));KIND=np.memmap('data/kind.u8',np.uint8,'r',shape=(h,w));MASK=np.memmap('data/mask.i16',np.int16,'r',shape=(h,w,4))
ix=lambda x,y:(int(np.clip(round((y-y0)/R),0,h-1)),int(np.clip(round((x-x0)/R),0,w-1)))
z_=lambda x,y:float(Z[ix(x,y)]);kd=lambda x,y:int(KIND[ix(x,y)]);mk=lambda x,y:MASK[ix(x,y)]/100.
P=[];N=[];C=[];M=[];SOL=[]     # solids: tilted boxes [cx,cy,cz, ax(3), ay(3), az(3), hx,hy,hz, kind]
rng=np.random.default_rng(5);GAME='game' in __import__('sys').argv    # game: no leaves, the page draws the trees from props
WH=(.92,.92,.92)
def add(p,f,mat,col,nrm=None):
    p=np.asarray(p,np.float32);f=np.asarray(f);t=p[f]
    if nrm is None and mat not in(5,6,7,11,12) and len(f)>2:   # a closed convex piece: its faces look out
        c=p.mean(0);n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);w=(n*(t.mean(1)-c)).sum(1)<0;f=np.where(w[:,None],f[:,::-1],f);t=p[f]
    if nrm is None: n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;n=np.repeat(n[:,None],3,1)
    else: n=np.asarray(nrm,np.float32)[f]
    P.append(t.astype(np.float32));N.append(n.astype(np.float32));C.append(np.broadcast_to(np.asarray(col,np.float32),(len(f),3)).copy());M.append(np.full(len(f),mat,np.uint8))
BF=[[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7],[4,5,6],[4,6,7],[0,2,1],[0,3,2]]
def beam(a,b,wa,ha,mat=1,col=WH,wb=None,hb=None,up=(0,0,1),solid=False):
    a,b=np.array(a,float),np.array(b,float);d=b-a;L=np.linalg.norm(d);d/=L;s=np.cross(d,up);s=s/np.linalg.norm(s) if np.linalg.norm(s)>1e-6 else np.array([1.,0,0]);u=np.cross(s,d);wb=wb or wa;hb=hb or ha;mat=13 if mat==1 and max(wa,ha)<1. else mat   # 13: too thin to throw a shadow a metre's map can hold
    p=[q+s*(i*W/2)+u*(j*H/2) for q,W,H in((a,wa,ha),(b,wb,hb)) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))];add(p,BF,mat,col)
    if solid: SOL.append([*((a+b)/2),*d,*s,*u,L/2,max(wa,wb)/2,max(ha,hb)/2])
def bx(o,u,L,W,za,zb,mat=1,col=WH,solid=False):
    u=np.array(u,float);u/=np.hypot(*u);n=np.array([-u[1],u[0]]);o=np.array(o,float);p=[[*(o+u*a*L/2+n*b*W/2),z] for z in(za,zb) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))];add(p,BF,mat,col)
    if solid: SOL.append([*o,(za+zb)/2,*u,0,*n,0,0,0,1,L/2,W/2,(zb-za)/2])
SH=json.load(open('data/shapes.json'));keel=unary_union([Polygon(q) for q in SH['keel']]);kp=prep(keel)
# ---- decks
DK=json.load(open('data/decks.json'))
for d in DK:
    q=np.array(d['p']);
    if Polygon(q).exterior.is_ccw is False: q=q[::-1]
    c=np.array(d['c']);n=len(q);zt=d['z']+d['gx']*(q[:,0]-c[0])+d['gy']*(q[:,1]-c[1])
    # top, fine enough to bend
    if 's' in d:                        # a hung green with a surface of its own
        a_,b_,w_,h_,v_=d['s'];v_=np.array(v_,float).reshape(h_,w_)/1000;I=[(x,y) for x in np.arange(a_,a_+w_,1.5) for y in np.arange(b_,b_+h_,1.5) if Polygon(q).buffer(-.7).contains(Point(x,y))]
        E_=np.array([Polygon(q).exterior.interpolate(t).coords[0] for t in np.arange(0,Polygon(q).exterior.length,1.5)]);T_=np.vstack([q,E_,I]);from scipy.spatial import Delaunay;from scipy.ndimage import map_coordinates as mc_
        zf=lambda x,y:d['z']+d['gx']*(x-c[0])+d['gy']*(y-c[1])+mc_(v_,[y-b_,x-a_],order=1,mode='nearest');f_=Delaunay(T_,qhull_options='QJ').simplices;A_=T_[f_];e1=A_[:,1]-A_[:,0];e2=A_[:,2]-A_[:,0];ar=e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0];f_=np.where(ar[:,None]<0,f_[:,::-1],f_)[(np.abs(ar)>.02)&np.array([Polygon(q).buffer(.01).contains(Point(p)) for p in A_.mean(1)])]
        nx=-(zf(T_[:,0]+.8,T_[:,1])-zf(T_[:,0]-.8,T_[:,1]))/1.6;ny=-(zf(T_[:,0],T_[:,1]+.8)-zf(T_[:,0],T_[:,1]-.8))/1.6;nn=np.c_[nx,ny,np.ones(len(nx))];add(np.c_[T_,zf(T_[:,0],T_[:,1])],f_,7,(1,1,1),nn/np.linalg.norm(nn,axis=1,keepdims=True))
    else: add(np.vstack([np.c_[q,zt],[*c,d['z']]]),[[i,(i+1)%n,n] for i in range(n)],7,(1,1,1))
    qo=c+(q-c)*(1+1.0/np.linalg.norm(q-c,axis=1,keepdims=True));k=.62 if d['nm']!='gang' else .9;qb=c+(q-c)*k
    pp=np.vstack([np.c_[q,zt+.02],np.c_[qo,zt+.35],np.c_[qo,zt-1.3],np.c_[qb,zt-d['th']]]);f=[]
    for l in range(3):
        for i in range(n): j=(i+1)%n;a,b,e,g=l*n+i,l*n+j,(l+1)*n+i,(l+1)*n+j;f+=[[a,b,g],[a,g,e]]
    f+=[[3*n,3*n+i+1,3*n+i] for i in range(1,n-1)];add(pp,f,1,WH)
dk=lambda nm:[d for d in DK if d['nm']==nm][0]
def pz(x,y):
    for d in DK:
        if Polygon(d['p']).contains(Point(x,y)): return d['z']+d['gx']*(x-d['c'][0])+d['gy']*(y-d['c'][1])
    return z_(x,y)
# ---- the walls, as clean faces: down to the glass in decks with planted ledges, round the court, the louvres' slots, the terraces
CUTS=[]
def face(a,b,za,zb,z0,n,mat=11):   # an upright face from a to b, tops za, zb, foot z0, looking along n
    p=[[*a,z0],[*b,z0],[*b,zb],[*a,za]];add(p,[[0,1,2],[0,2,3]],mat,WH,np.repeat([[n[0],n[1],0.]],4,0))
def shelf(a,b,c,d,z,mat=1): add([[*a,z],[*b,z],[*c,z],[*d,z]],[[0,1,2],[0,2,3]],mat,WH,np.repeat([[0,0,1.]],4,0))
def ringw(poly,prof,hedge=False,lines=False):   # lines: only some of its edges drop, so each is cut on its own
    e=np.array(poly.exterior.coords)[:-1]
    if not poly.exterior.is_ccw: e=e[::-1]
    n=len(e);off={}
    for i in range(n):
        u=e[i]-e[i-1];v=e[(i+1)%n]-e[i];u/=np.hypot(*u);v/=np.hypot(*v);nu=np.array([-u[1],u[0]]);nv=np.array([-v[1],v[0]]);m_=nu+nv;m_/=np.hypot(*m_);off[i]=m_/max(.35,m_@nu)
    if not lines: CUTS.append(['ring',[list(map(float,q)) for q in np.r_[e,e[:1]]]])
    for i in range(n):
        a,b=e[i],e[(i+1)%n];oa,ob=off[i],off[(i+1)%n];L=np.hypot(*(b-a));u=(b-a)/L;nn=np.array([-u[1],u[0]]);k=max(1,int(L/6));
        for j in range(k):
            t0,t1=j/k,(j+1)/k;P0=a+(b-a)*t0;P1=a+(b-a)*t1;mid=(P0+P1)/2
            if not(-60<=mid[1]<=1719 and abs(mid[0])<424): continue
            pf=prof(mid,nn);O=lambda d:(P0+(oa*(1-t0)+ob*t0)*d,P1+(oa*(1-t1)+ob*t1)*d)
            zt=[z_(*(P0-nn*.8)),z_(*(P1-nn*.8))];d0=0.
            if lines and pf: CUTS.append(['line',[P0.tolist(),P1.tolist()],nn.tolist()])
            for d,z,led in pf:      # at d metres in, the wall drops to z, then a ledge out to led
                q0,q1=O(d);face(q0,q1,*zt,z,nn);zt=[z,z]
                if led:
                    r0,r1=O(led);shelf(q0,q1,r1,r0,z)
                    if hedge and rng.random()<.74:
                        w=.8 if led-d<3 else 1.7;h0=rng.uniform(1.1,1.9);c0,c1=O(d+.5);g0,g1=O(d+.5+w*1.1);m0=(c0+g0)/2+u*.25;m1=(c1+g1)/2-u*.25;beam((*m0,z+h0/2),(*m1,z+h0/2),w,h0,12,(1,1,1))
def kprof(p,n):
    top=z_(*(p-n*2))
    if p[1]>1400: return [(.6,-5,3.6),(3.6,-14,0)] if top>-4 else [(.2,-14,0)]
    return [(.6,-6,3.6),(3.6,-14.5,8.4),(8.4,-24,0)] if top>-8 else [(.6,-19,5.),(5.,-24,0)]
for q in ([keel] if keel.geom_type=='Polygon' else keel.geoms): ringw(q,kprof,True)
for q in SH['pit']:
    q=Polygon(q);ringw(q,lambda p,n:[(.15,-14.2,0)] if z_(*(p-n*2.2))>-10 else [],lines=True)
for i,(a,b) in enumerate(LV[:-1]): ringw(Polygon(lv(b,LV[i+1][0],-43,43)),lambda p,n:[(.1,-9,0)])
ringw(Polygon(lv(LV[0][0]-9,LV[0][0],-43,43)),lambda p,n:[(.1,-9,0)])
for q in SH['lake']: ringw(Polygon(q),lambda p,n:[(.04,.55,0)])
for r,row in enumerate(BOARD):
    for c,ch in enumerate(row):
        if ch=='W': ringw(Polygon([b5((c-2.5+a)*CS+(1-2*a),(r-3.5+e)*CS+(1-2*e)) for a,e in((0,0),(1,0),(1,1),(0,1))]),lambda p,n:[(.04,-14.75,0)])
q=Polygon(JUT9).buffer(0).union(Polygon([(140,1462),(222,1462),(226,1584),(150,1584)])).difference(keel.buffer(.4));ringw(q if q.geom_type=='Polygon' else max(q.geoms,key=lambda a:a.area),lambda p,n:[(.1,z_(*(p+n*2.))-.3,0)] if z_(*(p-n*1.8))-z_(*(p+n*2.))>1 else [],lines=True)
for sd,ya,yb,pr_,rows in((1,-60,385,118,[(322,7),(354,14),(386,21)]),(1,1010,1720,130,[(300,6),(340,13),(380,20)]),(-1,-60,280,124,[(326,7),(360,14),(392,21)]),(-1,880,1076,98,[(352,7),(388,14)]),(-1,1500,1720,120,[(330,7),(368,14)])):
    for x_,zt in rows:
        ys=np.unique(np.r_[max(ya,-60),np.arange(np.ceil(ya/(pr_/2)),np.floor(yb/(pr_/2))+1)*pr_/2,min(yb,1719)]);ed=(x_-330)*.35;pts=[(sd*(x_+22*abs(((y/pr_)%1)-.5)*2),y) for y in ys if ya-1<=y<=yb+1];cl=[]
        for (a,b) in zip(pts[:-1],pts[1:]):
            a,b=np.array(a),np.array(b);k=max(1,int(np.hypot(*(b-a))/6))
            for j in range(k):
                p0=a+(b-a)*j/k;p1=a+(b-a)*(j+1)/k;m_=(p0+p1)/2
                if min(m_[1]-ya,yb-m_[1])<max(ed,0)+1 or abs(m_[0])>420: continue
                u=(p1-p0)/np.hypot(*(p1-p0));nn=np.array([-u[1],u[0]]);nn=nn if nn[0]*sd<0 else -nn;lo=[z_(*(p+nn*2.4)) for p in(p0,p1)];hi=[z_(*(p-nn*1.8)) for p in(p0,p1)]
                if min(hi)-max(lo)>1.5: face(p0,p1,hi[0]+.05,hi[1]+.05,min(lo)-.4,nn);beam((*(p0-nn*.35-u*.05),hi[0]+.25),(*(p1-nn*.35+u*.05),hi[1]+.25),1.3,.8);CUTS.append(['line',[p0.tolist(),p1.tolist()],nn.tolist()])
# a white coping along the lip of the keel
DU=unary_union([Polygon(d['p']).buffer(1.5) for d in DK])
for q in ([keel] if keel.geom_type=='Polygon' else keel.geoms):
    e=np.array(q.exterior.coords);
    if not q.exterior.is_ccw: e=e[::-1]
    for a,b in zip(e[:-1],e[1:]):
        L=np.hypot(*(b-a));n=max(1,int(L/3));u=(b-a)/max(L,1e-6);o=np.array([u[1],-u[0]]);T_=np.linspace(0,1,n+1);zz=[z_(*(a+(b-a)*t+o*.9)) for t in T_]
        for i in range(n):
            p,r=a+(b-a)*T_[i],a+(b-a)*T_[i+1]
            if DU.contains(Point(*((p+r)/2))) or abs(p[0])>430 or not -60<p[1]<1719: continue
            beam((*(p+o*.2-u*.03),zz[i]-.5),(*(r+o*.2+u*.03),zz[i+1]-.5),1.1,1.3,13)
# ribs of the hull, crossing the keel low down; struts under the lawns
for y in np.arange(-40,1720,120.):
    q=keel.intersection(LineString([(-450,y),(450,y)]));gs=[q] if q.geom_type=='LineString' else list(getattr(q,'geoms',[]))
    for s in gs:
        if s.length<20: continue
        (a,_),(b,_)=s.coords[0],s.coords[-1];beam((a-1,y,-20.5 if y<1400 else -12.6),(b+1,y,-20.5 if y<1400 else -12.6),4,5)
for d in DK:
    if d['nm'] in('finger','green1','walk'):
        c=np.array(d['c']);q=np.array(d['p']);r=q[np.argmax(q[:,0])];l=q[np.argmin(q[:,0])]
        for o in(-9,9): beam((c[0]+22,c[1]+o,-18),(c[0]-14,c[1]+o*.6,d['z']-d['th']+.6),2.2,2.2)
# the cradle's two portals and its cables
A=np.array([.517,.857]);B=np.array([.857,-.517]);c0=np.array([-30.,470.]);cq=np.array(CRAD,float)
for o in(-50,):
    c=c0+A*o;l,r=c-B*58,c+B*58;ap=(*(c-A*14),62.)
    for e in(l,r): beam((*e,z_(*e)-2),ap,5.5,4.2,1,WH,3.,2.6,up=(*A,0),solid=True)
    for q in cq:
        beam((*(c-A*13.6),60.),(*q,dk('cradle')['z']+.2),.34,.34,1,(.95,.95,.95))
# ---- the gate: the foot of a spoke, two legs and the shaft they become
gu=np.array(GATE['u']);gn=np.array([-gu[1],gu[0]]);gc=np.array(GATE['c']);W2=GATE['w']/2;GH=GATE['h']
for sd in(-1,1):
    b=gc+gn*sd*(W2+7.5);beam((*b,-3.),(*(gc+gn*sd*4.2),GH+10),15,13,1,WH,9.5,11,up=(*gu,0),solid=True)
    bx(b,gn,27,22,-3,3.2,1,WH,True)
json.dump(dict(gate=[*gc.tolist(),GH]),open('data/spoke.json','w'))
# ---- the glasshouse
g=lambda s,t:np.array(q3(s,t));zb=float(np.mean([z_(*g(s,t)) for s in(-20,0,20) for t in(-12,0,12)]))-.3;Hw=10.;Hr=18.;TW=23.;TO=10.5;S0,S1=-27.,33.
P3=lambda s,t,z:np.array([*(G3+D3*s+N3*t),zb+z])
def pane(a,b,c,d,hit=True): add([a,b,c,d],[[0,1,2],[0,2,3]],5,(1,1,1))
def solid_pane(a,b,z0_,z1_):  # upright glass from a to b
    a,b=np.array(a),np.array(b);d=b[:2]-a[:2];L=np.hypot(*d);d/=L;SOL.append([*((a+b)[:2]/2),zb+(z0_+z1_)/2,*d,0,-d[1],d[0],0,0,0,1,L/2,.6,(z1_-z0_)/2])
for sd in(-1,1):
    pane(P3(S0,sd*TW,0),P3(S1,sd*TW,0),P3(S1,sd*TW,Hw),P3(S0,sd*TW,Hw));pane(P3(S0,sd*TW,Hw),P3(S1,sd*TW,Hw),P3(S1,sd*TO,Hr),P3(S0,sd*TO,Hr));solid_pane(P3(S0,sd*TW,0),P3(S1,sd*TW,0),0,Hw)
    a,b=P3((S0+S1)/2,sd*TW,Hw),P3((S0+S1)/2,sd*TO,Hr);ds=(b-a)/np.linalg.norm(b-a);SOL.append([*((a+b)/2),D3[0],D3[1],0,*ds,*np.cross([*D3,0],ds),(S1-S0)/2,np.linalg.norm(b-a)/2,.5])
    for s in np.linspace(S0,S1,11): beam(P3(s,sd*TW,0),P3(s,sd*TW,Hw),.45,.45);beam(P3(s,sd*TW,Hw),P3(s,sd*TO,Hr),.42,.5)
    for z in(3.4,6.7,Hw): beam(P3(S0,sd*TW,z),P3(S1,sd*TW,z),.3,.3)
    for f in(.33,.66,1): beam(P3(S0,sd*(TW+(TO-TW)*f),Hw+(Hr-Hw)*f),P3(S1,sd*(TW+(TO-TW)*f),Hw+(Hr-Hw)*f),.3 if f<1 else .9,.3 if f<1 else .9)
    for s_ in(S0,S1):
        for t in np.linspace(TW,9.,5): zt=Hw+(Hr-Hw)*np.clip((TW-t)/(TW-TO),0,1);beam(P3(s_,sd*t,0),P3(s_,sd*t,zt),.5,.5)
        q=[P3(s_,sd*TW,0),P3(s_,sd*9,0),P3(s_,sd*9,Hr),P3(s_,sd*TO,Hr),P3(s_,sd*TW,Hw)];add(q,[[0,1,2],[0,2,3],[0,3,4]],5,(1,1,1));solid_pane(P3(s_,sd*TW,0),P3(s_,sd*9,0),0,15)
    # the petals: roof lights folded open
    for s in np.linspace(S0+3,S1-9,6): a,b=P3(s,sd*TO,Hr),P3(s+6,sd*TO,Hr);u_=P3(s,sd*(TO+3.2),Hr+7);v_=P3(s+6,sd*(TO+3.2),Hr+7);pane(a,b,v_,u_);beam(a,u_,.3,.3);beam(b,v_,.3,.3);beam(u_,v_,.3,.3)
beam(P3(S1,-9,Hr),P3(S1,9,Hr),.9,.9);beam(P3(S0,-9,Hr),P3(S0,9,Hr),.9,.9);beam(P3(S0,-9,12),P3(S0,9,12),.5,.5);pane(P3(S0,-9,12),P3(S0,9,12),P3(S0,9,Hr),P3(S0,-9,Hr));solid_pane(P3(S0,-9,0),P3(S0,9,0),12,Hr)
pane(P3(S1,-9,0),P3(S1,9,0),P3(S1,9,Hr),P3(S1,-9,Hr));solid_pane(P3(S1,-9,0),P3(S1,9,0),0,Hr)
# ---- falls out of the weir and into the hanging court
def fall(a,b,zt,zb_,off):
    a,b=np.array(a),np.array(b);d=(b-a)/np.hypot(*(b-a));n=np.array([-d[1],d[0]])*off;N_=15;zz=np.linspace(0,1,N_);p=[]
    for k in zz: z=zt+(zb_-zt)*k;o=n*(np.interp(-z,[1.4,6.2,14.8,23.7],[.9,3.9,8.7,9.8]) if zb_<-15 else .5+1.4*k);p+=[[*(a+o),z],[*(b+o),z]]
    add(p,[[2*i,2*i+1,2*i+3] for i in range(N_-1)]+[[2*i,2*i+3,2*i+2] for i in range(N_-1)],6,(1,1,1))
ap=np.array(VOID8[1],float)
for e,sg in((np.array(VOID8[0],float),1),(np.array(VOID8[2],float),-1)):
    d=e-ap;L=np.hypot(*d);d/=L
    for s,wd in((24,18),(62,27),(106,22),(146,28)): fall(ap+d*(s-wd/2),ap+d*(s+wd/2),-1.4,-23.7,sg)
fall((-196,836),(-184,836),-.2,-13.8,-1);fall((-52,836),(-38,836),-.2,-13.8,-1)
# ---- villas on the terraces, the clubhouse
def villa(x,y,L,W,st,u=(0,1),z=None):
    z=z_(x,y) if z is None else z;L_,W_=L,W
    for k in range(st):
        bx((x,y),u,L_,W_,z+4*k-.5*(k==0),z+4*k+3.4,8,(.90,.90,.89));bx((x,y),u,L_+3,W_+3,z+4*k+3.4,z+4*k+4.,1,WH);L_*=.72;W_*=.78
    return z
lines=[LineString([t]+[H_['line'][1]]) for t,H_ in zip(TIPS,H)]+[LineString([q3(-60,s_),q3(5,s_)]) for s_ in(-16,16)]+[LineString([(8,1476),(90,1444),(140,1462),(172,1520)])]+[LineString(H_[k]) for H_ in H for k in('line','bold') if H_[k]]+[LineString([t,H_['line'][1]]) for H_ in H for t in H_['tees']];LU=unary_union(lines);play=prep(LU.buffer(17));wide=prep(LU.buffer(34))
nv=0
for sd,ys,xs in((1,np.arange(-30,380,47),(352,384,412)),(1,np.arange(1040,1710,52),(330,372,408)),(-1,np.arange(-30,270,50),(356,389,415)),(-1,np.arange(900,1060,50),(384,412)),(-1,np.arange(1520,1710,50),(360,404))):
    for y in ys:
        x=sd*(xs[rng.integers(len(xs))]);y=y+rng.uniform(-8,8)
        z4=[z_(x+a*8,y+b*15) for a in(-1,1) for b in(-1,1)]
        if max(z4)-min(z4)>1 or wide.contains(Point(x,y)): continue
        villa(x,y,rng.uniform(22,34),rng.uniform(11,15),int(rng.integers(2,4)));nv+=1
cz=.5;bx((262,1528),(0,1),92,30,cz-1,cz+5,8,(.9,.9,.89));bx((258,1528),(0,1),104,44,cz+5,cz+6.2);bx((264,1528),(0,1),64,22,cz+6.2,cz+11,8,(.9,.9,.89));bx((262,1528),(0,1),74,32,cz+11,cz+12);bx((232,1528),(0,1),70,1.2,cz-1,cz+.6)
for y in np.arange(1482,1576,11.): beam((238.5,y,cz-1),(238.5,y,cz+5),.8,.8)
SOL.append([262,1528,cz+4,1,0,0,0,1,0,0,0,1,22,50,8])
# ---- flags and tee markers
TC=[(.10,.10,.12),(.10,.28,.62),(.86,.86,.86),(.78,.16,.12)]
for H_ in (() if GAME else H):
    x,y=H_['pin'];z=pz(x,y);beam((x,y,z),(x,y,z+4),.09,.09,0,(.95,.95,.95),up=(0,1,0));add([[x,y,z+4],[x,y,z+2.9],[x+1.5,y+.5,z+3.5]],[[0,1,2]],0,(.85,.10,.08));bx((x,y),(1,0),.3,.3,z,z+.03,0,(.02,.02,.02))
    for i,t in enumerate(H_['tees']):
        t=np.array(t,float);d=np.array(H_['line'][1])-t;d/=np.hypot(*d);n=np.array([-d[1],d[0]])
        for sd in(-1,1): q=t+d*2.2+n*sd*2.7;bx(q,d,.55,.55,z_(*q),z_(*q)+.55,0,TC[i])
# ---- trees
ICO=None
def ico():
    t=(1+5**.5)/2;v=np.array([[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]],float);v/=np.linalg.norm(v[0]);f=np.array([[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]);return v,f
IV,IF=ico()
def tree(x,y,z,kind,s,nl=330):
    if GAME: return
    dd_=LU.distance(Point(x,y));nl=3000 if dd_<42 else 1300 if dd_<85 else 420
    r=rng
    if kind=='poplar': lob=[(np.array([r.normal(0,.12),r.normal(0,.12),k*1.9+4.2])*s,np.array([w_,w_,2.6])*s) for k,w_ in enumerate((1.5,1.75,1.85,1.8,1.65,1.45,1.2,.85))];tk=(.30,3.);col=np.array([.105,.200,.045])
    elif kind=='cedar': lob=[(np.array([r.normal(0,1.6),r.normal(0,1.6),4.6+k*2.5])*s,np.array([6.4-1.0*k,6.4-1.0*k,.95])*s) for k in range(5)];tk=(.55,12);col=np.array([.055,.120,.060])
    elif kind=='blossom': lob=[(np.array([2.3*np.cos(a),2.3*np.sin(a),4.6+r.normal(0,.5)])*s,np.array([2.4,2.4,1.9])*s) for a in np.arange(4)*1.57+r.random()]+[(np.array([0,0,6.])*s,np.array([2.6,2.6,2.])*s)];tk=(.30,4.);col=np.array([.80,.56,.62])
    else: lob=[(np.array([3.4*np.cos(a),3.4*np.sin(a),7.4+r.normal(0,1.)])*s,np.array([3.7,3.7,3.2])*s*r.uniform(.85,1.12)) for a in np.arange(5)*1.257+r.random()*6]+[(np.array([0,0,10.2])*s,np.array([4.1,4.1,3.4])*s)];tk=(.42,6.5);col=np.array([.095,.185,.040])
    col=col*r.uniform(.8,1.2)*np.array([r.uniform(.85,1.35),1,1]);o=np.array([x,y,z]);n=len(lob);k=max(12,nl//n);L=(.84 if kind!='poplar' else .66)*s**.5*(330/nl)**.5
    beam(o-[0,0,.6],o+[0,0,tk[1]*s],tk[0]*2*s,tk[0]*2*s,4,(.19,.155,.12),tk[0]*s,tk[0]*s,up=(0,1,0))
    ps=[];ns=[];cs=[]
    for c,e in lob:
        d=r.normal(size=(k,3));d/=np.linalg.norm(d,axis=1,keepdims=True);d[:,2]=np.where(d[:,2]<-.55,-d[:,2],d[:,2]);p=o+c+d*e*r.uniform(.86,1.10,(k,1));nn=d/e;nn/=np.linalg.norm(nn,axis=1,keepdims=True)
        a=r.normal(size=(k,3));a-=nn*(a*nn).sum(1,keepdims=True)*.55;a/=np.linalg.norm(a,axis=1,keepdims=True);b=np.cross(nn,a);sz=L*r.uniform(.8,1.5,(k,1))*(1.35 if kind=='cedar' else 1)
        ps.append(np.stack([p+a*sz,p-a*sz*.5+b*sz*.87,p-a*sz*.5-b*sz*.87],1));m_=nn*.75+r.normal(size=(k,3))*.30;m_/=np.linalg.norm(m_,axis=1,keepdims=True);ns.append(np.repeat(m_[:,None],3,1));sh=np.clip(.72+.35*d[:,2:],.45,1.1)*r.uniform(.75,1.25,(k,1));cs.append(col*sh)
        v=o+c+IV*e*.74;add(v,IF,0,col*.42,IV/e/np.linalg.norm(IV/e,axis=1,keepdims=True))
    P.append(np.concatenate(ps).astype(np.float32));N.append(np.concatenate(ns).astype(np.float32));C.append(np.concatenate(cs).astype(np.float32));M.append(np.full(sum(map(len,ps)),3,np.uint8))
TR=[]
def put(x,y,kind,s,gap=5.,pad=8.,nl=330,force=False):
    if not(-416<x<416 and -55<y<1714): return
    k=kd(x,y)
    if k in(1,2,3,4,6) or keel.distance(Point(x,y))<3.5: return
    a=mk(x,y)
    if max(a[:3])>-pad or a[3]>-9: return
    if play.contains(Point(x,y)) and not force: return
    if any((x-t[0])**2+(y-t[1])**2<14**2 for t in TIPS): return
    if any((x-t[0])**2+(y-t[1])**2<(24 if i_<2 else 15)**2 for h_ in H for i_,t in enumerate(h_['tees'])) or (x>205 and 1462<y<1594) or (100<(np.array([x,y])-T7)@U7<525 and abs((np.array([x,y])-T7)@N7)<88): return
    if any(abs(x-t[0])<gap and abs(y-t[1])<gap for t in TR[-900:]): return
    if max(z_(x+3,y),z_(x-3,y),z_(x,y+3),z_(x,y-3))-min(z_(x+3,y),z_(x-3,y),z_(x,y+3),z_(x,y-3))>3.2: return
    TR.append((x,y,kind,s));tree(x,y,z_(x,y)-.2,kind,s,nl)
# rows down both sides of the keel
B_=keel.buffer(8.5,join_style=2)
for q in ([B_] if B_.geom_type=='Polygon' else B_.geoms):
    e=q.exterior
    for s in np.arange(0,e.length,13.): p=e.interpolate(s);put(p.x,p.y,'poplar' if int(s/13/9)%2 else 'lime',rng.uniform(.85,1.05) if int(s/13/9)%2 else .62,4,6)
# blossom round the lake and along the court's wall
for s in np.arange(0,2200,15.):
    e=Polygon(SH['lake'][0]).buffer(7).exterior
    if s<e.length: p=e.interpolate(s);put(p.x,p.y,'blossom',rng.uniform(.8,1.1),6,7)
for y in np.arange(486,832,14.): put(-236,y,'lime',.7,4)
# the wood in the banked turn
for k in range(150): put(rng.uniform(196,300),rng.uniform(540,730),'lime' if rng.random()<.75 else 'cedar',rng.uniform(.8,1.15),8,9)
n=0
for k in range(16000):
    if len(TR)>2300: break
    x,y=rng.uniform(-414,414),rng.uniform(-55,1712)
    k_=kd(x,y)
    if k_==5 or rng.random()<.07:
        put(x,y,rng.choice(['lime','lime','lime','cedar','poplar']),rng.uniform(.75,1.2),8.5,11)
print('villas',nv,'trees',len(TR))
P=np.concatenate(P);N=np.concatenate(N);C=np.concatenate(C);M=np.concatenate(M);print('tris',len(P),np.isnan(P).any())
np.savez('data/tris-game.npz' if GAME else 'data/tris.npz',P=P,N=N,C=C,M=M);json.dump(SOL,open('data/solids.json','w'));json.dump(CUTS,open('data/cuts.json','w'));json.dump([[a,b,k,float(s),z_(a,b)-.2] for a,b,k,s in TR],open('data/trees.json','w'))
