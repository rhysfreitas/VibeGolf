# the ship, the mammoth, the camp, marker flags, boulders, bergs: what stands on the ice. Writes data/tris.npz, props.json and solids.json (what the ball can hit)
import numpy as np,json,cv2
from skimage.measure import marching_cubes
from spec import *
m=json.load(open('data/meta.json'));x0,y0,R,w,h=m['near'];Z=np.memmap('data/Z.f32',np.float32,'r',shape=(h,w));KIND=np.memmap('data/kind.u8',np.uint8,'r',shape=(h,w));MASK=np.memmap('data/mask.i16',np.int16,'r',shape=(h,w,4))
ix=lambda x,y:(int(np.clip(round((y-y0)/R),0,h-1)),int(np.clip(round((x-x0)/R),0,w-1)));z_=lambda x,y:float(Z[ix(x,y)]);kd=lambda x,y:int(KIND[ix(x,y)]);mk=lambda x,y:MASK[ix(x,y)]/100.
P=[];N=[];C=[];M=[];rng=np.random.default_rng(5);SOL=dict(cap=[],box=[]);PR=dict(flag=[],rock=[])   # things drawn many times: [x, y, z, turn, size, size 2, kind, chance]
def add(p,f,mat,col,nrm=None):
    p=np.asarray(p,np.float32);f=np.asarray(f);t=p[f]
    if nrm is None: n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;n=np.repeat(n[:,None],3,1)
    else: n=np.asarray(nrm,np.float32)[f]
    c=np.broadcast_to(np.asarray(col,np.float32),(len(f),3));P.append(t.astype(np.float32));N.append(n.astype(np.float32));C.append(c.copy());M.append(np.full(len(f),mat,np.uint8))
def tube(a,b,ra,rb,mat,col,n=7,cap=True):
    a=np.array(a,float);b=np.array(b,float);d=(b-a)/np.linalg.norm(b-a);u=np.cross(d,[0,0,1.] if abs(d[2])<.9 else [1.,0,0]);u/=np.linalg.norm(u);v=np.cross(d,u);t=np.linspace(0,2*np.pi,n,endpoint=False);q=np.cos(t)[:,None]*u+np.sin(t)[:,None]*v
    p=np.r_[a+q*ra,b+q*rb,[a],[b]];f=[]
    for i in range(n): j=(i+1)%n;f+=[[i,j,n+j],[i,n+j,n+i]]+([[2*n,j,i],[2*n+1,n+i,n+j]] if cap else [])
    add(p,f,mat,col,np.r_[q,q,[-d],[d]] if not cap else None)
def hexa(p,mat,col): add(p,[[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7],[4,5,6],[4,6,7],[0,2,1],[0,3,2]],mat,col)
def box(o,ang,L,Wd,za,zb,mat,col,tp=1.): c,s=np.cos(ang),np.sin(ang);hexa([[o[0]+(a*L/2*k)*c-(b*Wd/2*k)*s,o[1]+(a*L/2*k)*s+(b*Wd/2*k)*c,z] for z,k in((za,1),(zb,tp)) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))],mat,col)
# ---------------- the ship: u along the keel (bow -), v across, w up from the keel
WOOD=(.135,.092,.064);DK=(.30,.235,.17);PALE=(.52,.44,.30);SAIL=(.60,.55,.46)
CS=np.array([1165.,203.]);AX=np.array([-.707,.707]);AC=np.array([-.707,-.707])*-1
def half(sgn):
    piv=11.*sgn;pit=np.radians(8.5 if sgn<0 else 6.5)*(-sgn)*-1;roll=np.radians(9 if sgn<0 else -13);yaw=np.radians(5*sgn);off=np.array([0,0,-5.2 if sgn<0 else -4.4])
    def T(p):
        p=np.array(p,float).reshape(-1,3).copy();u=p[:,0]-piv;v,w_=p[:,1],p[:,2];c,s=np.cos(roll),np.sin(roll);v,w_=v*c-w_*s,v*s+w_*c;a=abs(pit);c,s=np.cos(a),np.sin(a);uu=np.abs(u);u,w_=np.sign(sgn)*(uu*c-w_*s*1.0),uu*s+w_*c;c,s=np.cos(yaw),np.sin(yaw);u,v=u*c-v*s,u*s+v*c;u=u+piv+off[0]
        xy=CS+u[:,None]*AX+v[:,None]*AC;return np.c_[xy,w_+off[2]+1.]
    return T
Lh=42.;DEP=17.
def beam(u,w_):
    t=np.clip(abs(u)/Lh,0,1);k=np.clip(w_/DEP,0,1);p=2.6 if u<0 else 3.4;rake=(1-k)*(.16 if u<0 else .10);t=np.clip(t/(1-rake),0,1);pl=(1-t**p)**.8 if u<0 else (1-t**p*(.55+.45*(1-k)))**.8;return 9.0*pl*(np.sin(np.pi/2*np.clip(k*1.9,0,1))**.62)*(1-.10*np.clip(k-.6,0,1)/.4)
def sheer(u): return DEP+2.6*(abs(u)/Lh)**2*(1.5 if u<0 else 1.)
def quads(T,p,q,mat,col,nr=None): p=np.array(p);add(T(p.reshape(-1,3)),q,mat,col)
MASTS=[]
for sgn in(-1,1):
    T=half(sgn);rows=26;ws=np.linspace(0,1,rows+1);cut=11+rng.uniform(0,3.8,rows)+3*np.abs(np.sin(np.arange(rows)*.7));us=np.linspace(0,1,26)
    for side in(-1,1):
        for r in range(rows):
            uu=cut[r]+(Lh-cut[r])*us;p=[];f=[]
            for u in uu*sgn:
                for w_ in(ws[r],ws[r+1]): p.append([u,side*beam(u,w_*DEP),w_*sheer(u)])
            for i in range(len(us)-1): a=2*i;f+=[[a,a+2,a+3],[a,a+3,a+1]]
            hs=rng.random()<.10 and r>5
            col=np.array(WOOD)*rng.uniform(.75,1.2)
            if r in(20,): col=np.array(PALE)
            if r in(21,22): col=np.array((.075,.085,.10))
            if hs: k=int(rng.integers(3,18))*2;f=f[:k]+f[k+4:]
            quads(T,p,f,4,col);q=np.array(p);q[:,1]*=.955;quads(T,q,f,4,np.array(WOOD)*.55)
    for u in np.arange(12.5,40,2.1)*sgn:     # ribs
        for side in(-1,1):
            pr=[[u,side*beam(u,k*DEP)*.95,k*sheer(u)] for k in np.linspace(.03,1.05,9)]
            q=T(pr);[tube(q[i],q[i+1],.2,.2,4,np.array(WOOD)*.7,5,False) for i in range(8)]
    for lv,k in((.90,DK),(.60,np.array(DK)*.6),(.33,np.array(DK)*.5)):  # decks
        st=np.arange(11.5+rng.uniform(0,2),40.8,1.2)*sgn;p=[];f=[]
        for u in st:
            b=beam(u,lv*DEP)*.97;zz=lv*sheer(u);p+=[[u,-b,zz],[u,b,zz],[u,-b,zz-.3],[u,b,zz-.3]]
        for i in range(len(st)-1): a=4*i;f+=[[a,a+4,a+5],[a,a+5,a+1],[a+2,a+7,a+6],[a+2,a+3,a+7]]
        f+=[[0,1,3],[0,3,2]];quads(T,p,f,4,k)
        for j in np.linspace(-.8,.8,6):
            u=(11.5-rng.uniform(.5,3))*sgn;b=beam(12*sgn,lv*DEP)*j;q=T([[13*sgn,b,lv*DEP-.4],[u,b*1.03,lv*DEP-.5-rng.uniform(0,.8)]]);tube(q[0],q[1],.24,.2,4,np.array(WOOD)*.8,5)
    for side in(-1,1):   # rail
        pr=T([[u,side*(beam(u,DEP)+.1),sheer(u)+.05] for u in np.linspace(14,41,18)*sgn]);[tube(pr[i],pr[i+1],.22,.22,4,PALE,5,False) for i in range(17)]
    if sgn<0:
        q=T([[-40,0,18.2],[-60,0,24.5]]);tube(q[0],q[1],.55,.2,4,DK,8);bs=q[1]
        q=T([[-41.5,0,1],[-44.3,0,19.8]]);tube(q[0],q[1],.5,.42,4,WOOD,7)
    else:
        def dk(u0,u1,v0,v1,z0_,z1_,mat,col): hexa(T([[a,b,c] for c in(z0_,z1_) for a,b in((u0,v0),(u1,v0),(u1,v1),(u0,v1))]),mat,col)
        dk(33.5,39.5,-4.2,4.2,16.6,20.2,4,DK);dk(33,40,-4.7,4.7,20.2,20.6,4,PALE);dk(21.5,27,-2.6,2.6,15.5,18.4,4,np.array(DK)*.9)
        q=T([[23.6,0,18],[23.4,0,26]]);tube(q[0],q[1],1.15,1.1,4,(.42,.33,.12),12);q=T([[23.42,0,24.6],[23.4,0,26.05]]);tube(q[0],q[1],1.2,1.2,4,(.05,.05,.055),12)
    for u,Hm,yards in(([(-25,43,(16,25,33))] if sgn<0 else [(15.5,47,(17,28,37)),(31.5,36,())])):
        b,t=T([[u,0,8],[u,0,14+Hm]]);tube(b,t,.72,.26,4,DK,9);MASTS.append((b,t));SOL['cap'].append([*b.tolist(),*t.tolist(),.8]);d=(t-b)/np.linalg.norm(t-b)
        cr=T([[u,0,0],[u,1,0]]);cv=cr[1]-cr[0];cv/=np.linalg.norm(cv)
        for i,y in enumerate(yards):
            o=T([[u-.5,0,14+y]])[0];ln=(11.5,9.4,7)[i];tl=rng.uniform(-.13,.13)+(.33 if (sgn>0 and i==1) else 0);dd=cv*np.cos(tl)+d*np.sin(tl);tube(o-dd*ln,o+dd*ln,.26,.26,4,DK,7)
            for k in np.linspace(-.9,.82,12):       # furled canvas, and one torn sail left hanging
                a,c=o+dd*ln*k,o+dd*ln*(k+.16);tube(a-d*.45,c-d*.45,.42+.12*rng.random(),.42,6,np.array(SAIL)*rng.uniform(.8,1.1),7)
            if (sgn,i) in((-1,1),(1,0)):
                n=16;p=[];f=[];hh=7.6;tn=np.cross(dd,d)
                for a in range(n+1):
                    k=-.86+1.35*a/n;le=hh*(.35+.65*abs(np.sin(a*1.7+i))*(1-.5*a/n))
                    for q in range(5): p.append(o+dd*ln*k-d*(.4+le*q/4)+tn*(1.3*np.sin(q*.8)+.5*np.sin(a*.9)))
                for a in range(n):
                    for q in range(4): A=a*5+q;f+=[[A,A+1,A+6],[A,A+6,A+5]]
                add(p,f,6,SAIL)
        if not yards:
            a,b2=T([[u+.6,0,22],[u+17,0,27]]);tube(a,b2,.28,.2,4,DK,7);a2,b3=T([[u+.5,0,42],[u+11,0,48]]);tube(a2,b3,.22,.16,4,DK,7)
        top=t-d*Hm*.12
        for side in(-1,1):
            for k in(-3.2,-1,1.2,3.4): q=T([[u+k,side*(beam(u+k,DEP)+.1),sheer(u)]])[0];tube(q,top,.075,.06,4,(.06,.055,.05),4,False)
    if sgn<0: tube(bs,MASTS[0][1]-(MASTS[0][1]-MASTS[0][0])*.1,.075,.06,4,(.06,.055,.05),4,False)
    cc=T([[27*sgn,0,8]])[0];SOL['box'].append([float(cc[0]),float(cc[1]),float(np.arctan2(AX[1],AX[0])),30.,15.,14.5 if sgn<0 else 15.])
tube(MASTS[1][1],MASTS[2][1],.07,.07,4,(.06,.055,.05),4,False)
for k in range(46):   # wreckage and heaved ice round the hull
    s=rng.uniform(-46,46);t=rng.choice([-1,1])*rng.uniform(7,14);q=CS+AX*s+AC*t
    if abs(s)<13 and rng.random()<.9: continue
    if mk(*q)[0]>-2: continue
    z=max(z_(*q),0);a=rng.uniform(0,3.1);l=rng.uniform(2.5,6.5);n=np.array([np.cos(a),np.sin(a)]);v=np.array([-n[1],n[0]]);r=rng.uniform(1.2,4.6);th=rng.uniform(.6,1.2);b=[q-n*l/2-v*l*.35,q-n*l/2+v*l*.35,q+n*l/2+v*l*.3,q+n*l/2-v*l*.28];hexa([[*b[0],z-.5],[*b[1],z-.5],[*b[2],z+r-th],[*b[3],z+r-th],[*b[0],z-.5+th],[*b[1],z-.4+th],[*b[2],z+r],[*b[3],z+r]],8,(1,1,1))
for k in range(16):
    s=rng.uniform(-13,13);t=rng.uniform(-22,22);q=CS+AX*s+AC*t
    if mk(*q)[0]>-1.5: continue
    z=max(z_(*q),0);a=rng.uniform(0,6.3);l=rng.uniform(2,6);tube((*q,z+.2),(q[0]+np.cos(a)*l,q[1]+np.sin(a)*l,z+rng.uniform(.3,1.4)),.22,.18,4,DK,6)
# ---------------- the mammoth, in a pane of old clear ice
def mammoth(o,face,S_):
    g=np.mgrid[-4.6:4.0:.09,-1.7:1.7:.09,-.1:4.6:.09].astype(np.float32);x,y,z=g
    def ell(c,r): return (np.sqrt(((x-c[0])/r[0])**2+((y-c[1])/r[1])**2+((z-c[2])/r[2])**2)-1)*min(r)
    def cap(a,b,ra,rb): a=np.array(a);b=np.array(b);d=b-a;t=np.clip(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/(d@d),0,1);return np.sqrt((x-a[0]-d[0]*t)**2+(y-a[1]-d[1]*t)**2+(z-a[2]-d[2]*t)**2)-(ra+(rb-ra)*t)
    def sm(a,b,k=.35): h_=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h_-k*h_*(1-h_)
    d=ell((.4,0,2.15),(1.75,.98,1.12));d=sm(d,ell((-.75,0,2.75),(1.05,.88,.98)),.5);d=sm(d,ell((1.65,0,1.75),(.8,.8,.95)),.4);d=sm(d,ell((-2.05,0,3.0),(.72,.62,.86)),.35);d=sm(d,ell((-2.0,0,3.75),(.45,.42,.42)),.3)
    for a,b in(((-1.0,.55,1.6),(-1.12,.58,.0)),((-.85,-.55,1.6),(-.6,-.58,.0)),((1.65,.5,1.5),(1.75,.55,0)),((1.55,-.5,1.5),(1.3,-.55,0))): d=sm(d,cap(a,b,.46,.33),.25)
    tr=[(-2.55,0,2.75),(-2.95,0,1.9),(-2.95,0,1.1),(-3.15,0,.55),(-3.5,0,.45)]
    for i in range(4): d=sm(d,cap(tr[i],tr[i+1],.36-.06*i,.30-.06*i),.18)
    for s in(-1,1): d=sm(d,ell((-1.65,.72*s,3.0),(.30,.12,.42)),.08)
    d=sm(d,cap((2.35,0,1.9),(2.55,0,1.0),.10,.07),.1)
    n_=np.sin(x*17+np.sin(z*3)*2)*np.sin(y*15)*.022+np.sin(x*31+y*9)*.012;d=d+n_-.05*np.clip((1.9-z)/1.2,0,1)*np.clip(1-abs(x)/2,0,1)*(1+np.sin(x*24))
    v_,f,nn,_=marching_cubes(d,0,spacing=(.09,)*3);v_=v_+[-4.6,-1.7,-.1];fx=np.array([np.cos(face),np.sin(face)]);sd=np.array([-fx[1],fx[0]])
    W_=lambda p:np.c_[np.array(o[:2])+(-p[:,:1])*S_*fx+p[:,1:2]*S_*sd,o[2]+p[:,2]*S_]
    import fast_simplification as FS;from scipy.spatial import cKDTree
    v2,f2=FS.simplify(v_.astype(np.float32),f.astype(np.int32),target_count=9000);nn=nn[cKDTree(v_).query(v2)[1]];v_,f=v2,f2
    nr=-nn;nw=np.c_[(-nr[:,:1])*fx+nr[:,1:2]*sd,nr[:,2]];add(W_(v_),f,10,(.30,.115,.050),nw)
    for s in(-1,1):
        q=np.array([(-2.45,.28*s,2.45),(-2.85,.50*s,1.75),(-3.35,.74*s,1.35),(-3.95,.80*s,1.35),(-4.4,.62*s,1.75),(-4.5,.36*s,2.25)]);q=W_(q)
        for i in range(5): tube(q[i],q[i+1],(.17-.026*i)*S_,(.17-.026*(i+1))*S_,0,(.74,.66,.48),9)
    e=W_(np.array([[-2.42,.50,3.18],[-2.42,-.50,3.18]]));
ys=561.;xs=np.arange(500,600,.75);zs=[z_(a,ys) for a in xs];ed=xs[[i for i,q in enumerate(zs) if q<22][0]];print('mammoth wall x',ed)
MX=ed+2.6;gz=min(z_(MX+3,ys),z_(MX,ys));mammoth((MX,ys+.5,gz+2.0),np.radians(74),1.75)
b=[(ed-7,ys-15),(ed+4.5,ys-12.5),(ed+7.2,ys-3),(ed+6.4,ys+7),(ed+3,ys+13.5),(ed-7,ys+15)];tz=[23,20.5,22.5,21.5,18,24];n=len(b)
p=[[*q,gz-1] for q in b]+[[q[0]-(0 if i in(0,5) else 1.6),q[1],gz+t-12] for i,(q,t) in enumerate(zip(b,tz))];f=[]
for i in range(n-1): f+=[[i,i+1,n+i+1],[i,n+i+1,n+i]]
add(p,f,7,(1,1,1));SOL['box'].append([float(ed-.5),ys-.5,0.,14.5,28.,float(gz+11)]);add(p[n:],[[0,1,2],[0,2,3],[0,3,4],[0,4,5]],8,(1,1,1))
# ---------------- pins and marker flags
def flag(x,y,z,H_,r,col,s=1.,az=2.6):
    tube((x,y,z-.2),(x,y,z+H_),r,r*.8,0,(.85,.83,.78) if s>1.5 else (.32,.24,.16),5);L=.95*s;d=np.array([np.cos(az),np.sin(az)]);v=np.array([-d[1],d[0]]);p=[];n=6
    for i in range(n+1): q=np.array([x,y])+d*L*i/n+v*.10*s*np.sin(i*1.3);p+=[[*q,z+H_-.02],[*q,z+H_-.60*s*(1-.22*i/n)]]
    add(p,[[2*i,2*i+1,2*i+3] for i in range(n)]+[[2*i,2*i+3,2*i+2] for i in range(n)],6,col)
def chai(p):
    p=np.array(p,float)
    for _ in range(3): q=np.roll(p,-1,0);p=np.stack([p*.8+q*.2,p*.2+q*.8],1).reshape(-1,2)
    return p
cnt=0
for h_ in H.values():
    for poly in h_['fair']:
        p=chai(poly);p=np.r_[p,p[:1]];d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];st=np.arange(6,d[-1],21. if h_['n']!=8 else 12)
        for s in st:
            q=np.array([np.interp(s,d,p[:,0]),np.interp(s,d,p[:,1])]);t=np.array([np.interp(s+1,d,p[:,0]),np.interp(s+1,d,p[:,1])])-q;t/=np.hypot(*t)+1e-9;best=None
            for o in np.arange(-6,9,.75):
                for g in(1,-1):
                    r=q+g*o*np.array([-t[1],t[0]]);a=mk(*r)
                    if -1.6<a[0]<-.7 and a[1]<-7 and a[2]<-1: best=r
            if best is not None and kd(*best) not in(4,5) and z_(*best)>.2: np.hypot(best[0]-552,best[1]-561)>19 and PR['flag'].append([*best,z_(*best),2.6+rng.uniform(-.3,.3),2.3,1.15,0,rng.random()]);cnt+=1
print('flags',cnt)
# ---------------- boulders on the ribbon and the shore
def rockb(x,y,r): PR['rock'].append([x,y,z_(x,y)-.25*r,rng.uniform(0,6.28),r*2,r*1.6,0 if rng.random()<.7 else 1,rng.random()])
def seen(x,y):   # nothing big between a tee and where it plays to
    for h_ in H.values():
        a1=np.array(h_['line'][1],float)
        for t in [*h_['tees'],TIPS[h_['n']][:2]]:
            t=np.array(t[:2],float);d=a1-t;L_=np.hypot(*d);d/=L_;q=np.array([x,y])-t;u=q@d;v=abs(q[0]*d[1]-q[1]*d[0])
            if -12<u<min(L_,110) and v<7+.05*max(u,0): return False
    return True
K=np.asarray(KIND);jj,ii=np.nonzero(K==6);sel=rng.integers(0,len(jj),3000);c=0
for s in sel:
    x,y=x0+R*ii[s],y0+R*jj[s];a=mk(x,y)
    r_=min(rng.lognormal(-.6,.55),2.2,(-a[0]-1.5)*.17)
    if a[0]<-2.2 and a[1]<-7 and a[2]<-3-r_*1.5 and a[3]<-3-r_ and r_>.2 and seen(x,y): rockb(x,y,r_);c+=1
print('boulders',c)
# ---------------- the expedition camp
def tent(x,y,a,L,Wd,Ht,col):
    SOL['box'].append([x,y,a,L*.9,Wd*.7,z_(x,y)+Ht*.8])
    z=z_(x,y)-.1;c,s=np.cos(a),np.sin(a);f=lambda u,v,w_:[x+u*c-v*s,y+u*s+v*c,z+w_];p=[f(-L/2,-Wd/2,0),f(L/2,-Wd/2,0),f(L/2,Wd/2,0),f(-L/2,Wd/2,0),f(-L/2*.94,0,Ht),f(L/2*.94,0,Ht)];add(p,[[0,1,5],[0,5,4],[2,3,4],[2,4,5],[0,4,3],[1,2,5]],6,col)
hx,hy=1204,296;z=z_(hx,hy);A=-.62;box((hx,hy),A,13,7.5,z-.5,z+3.4,4,(.33,.20,.12));c,s=np.cos(A),np.sin(A);f=lambda u,v,w_:[hx+u*c-v*s,hy+u*s+v*c,z+w_];SOL['box'].append([hx,hy,A,14.,8.6,z+5.])
add([f(-7.1,-4.4,3.1),f(7.1,-4.4,3.1),f(7.1,4.4,3.1),f(-7.1,4.4,3.1),f(-7.1,0,6.3),f(7.1,0,6.3)],[[0,1,5],[0,5,4],[2,3,4],[2,4,5],[0,4,3],[1,2,5]],4,(.24,.17,.12))
for u in(-4,0.2,4): hexa([f(u+a,b,w_) for w_ in(1.3,2.6) for a,b in((-.65,-3.86),(.65,-3.86),(.65,-3.7),(-.65,-3.7))],9,(1.,.55,.16))
tube(f(3.5,1.2,4.5),f(3.5,1.2,8.2),.3,.26,0,(.06,.06,.065),8)
for x,y,a in((1186,284,.4),(1190,306,-.2),(1222,302,.9),(1238,298,-.5)): tent(x,y,a,5.6,4.4,2.9,(.78,.55,.24) if x%4 else (.70,.62,.46))
for k in range(22): x,y=hx+rng.uniform(-24,26),hy+rng.uniform(-13,12);(abs(x-hx)<9 and abs(y-hy)<8) or mk(x,y)[1]>-8 or box((x,y),rng.uniform(0,3),rng.uniform(.7,1.6),rng.uniform(.6,1.1),z_(x,y)-.1,z_(x,y)+rng.uniform(.5,1.3),4,(.34,.24,.14))
fx,fy=1214,284;tube((fx,fy,z_(fx,fy)-.3),(fx,fy,z_(fx,fy)+12),.12,.08,0,(.75,.72,.66),7);flag(fx,fy,z_(fx,fy)+9.2,2.8,.05,(1.,.24,.06),4.)
# ---------------- bergs out in the bay
for k in range(46):
    r=rng.uniform(120,2300);x,y=rng.uniform(-900,2300),-60-r
    s=rng.lognormal(3.0,.6);n=int(rng.integers(5,9));a=np.sort(rng.uniform(0,2*np.pi,n));rr=s*rng.uniform(.6,1.2,n);th=s*rng.uniform(.4,1.1);g=rng.uniform(-.5,.5,2);b=np.c_[x+rr*np.cos(a)*1.5,y+rr*np.sin(a)];tp=np.maximum(th+(b-[x,y])@g,1.5)
    p=[[*q,-2] for q in b]+[[*(q*.94+np.array([x,y])*.06),t] for q,t in zip(b,tp)]+[[x,y,th]];f=[]
    for i in range(n): j=(i+1)%n;f+=[[i,j,n+j],[i,n+j,n+i],[n+i,n+j,2*n]]
    add(p,f,8,(1,1,1))
np.savez('data/tris.npz',P=np.concatenate(P).reshape(-1,9),N=np.concatenate(N).reshape(-1,9),C=np.concatenate(C),M=np.concatenate(M));json.dump(SOL,open('data/solids.json','w'),default=float);print('tris',sum(map(len,M)),[ [np.round(a,1).tolist() for a in q] for q in MASTS])
json.dump(PR,open('data/props.json','w'),default=float);print({k:len(v) for k,v in PR.items()})
