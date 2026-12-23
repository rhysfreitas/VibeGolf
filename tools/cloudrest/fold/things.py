import numpy as np,json
from spec import *
m=json.load(open('data/meta.json'));x0,y0,R,w,h=m['near'];Z=np.memmap('data/Z.f32',np.float32,'r',shape=(h,w));KIND=np.memmap('data/kind.u8',np.uint8,'r',shape=(h,w));MASK=np.memmap('data/mask.i16',np.int16,'r',shape=(h,w,4))
ij=lambda x,y:(np.clip(np.round((np.asarray(y)-y0)/R).astype(int),0,h-1),np.clip(np.round((np.asarray(x)-x0)/R).astype(int),0,w-1))
z_=lambda x,y:Z[ij(x,y)]
P=[];N=[];C=[];M=[];SOL=dict(box=[],roof=[]);rng=np.random.default_rng(5)
def add(p,f,mat,col,nrm=None):
    p=np.asarray(p,np.float32);f=np.asarray(f);t=p[f]
    if nrm is None: n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;n=np.repeat(n[:,None],3,1)
    else: n=np.asarray(nrm,np.float32)[f]
    c=np.broadcast_to(np.asarray(col,np.float32),(len(f),3));P.append(t.astype(np.float32));N.append(n.astype(np.float32));C.append(c.copy());M.append(np.full(len(f),mat,np.uint8))
def fr(o,a): a=np.radians(a);u=np.array([np.cos(a),np.sin(a)]);return np.array(o,float),u,np.array([-u[1],u[0]])
def tap(o,a,L0,W0,L1,W1,za,zb,mat,col):
    o,u,n=fr(o,a);p=[]
    for z,L,W in((za,L0,W0),(zb,L1,W1)):
        for s,t in((-1,-1),(1,-1),(1,1),(-1,1)): p.append([*(o+u*s*L/2+n*t*W/2),z])
    add(p,[[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7],[4,5,6],[4,6,7],[0,2,1],[0,3,2]],mat,col)
def quad(o,a,s0,s1,t,za,zb,mat,col):   # a flat panel on a wall
    o,u,n=fr(o,a);p=[[*(o+u*s+n*t),z] for s,z in((s0,za),(s1,za),(s1,zb),(s0,zb))];add(p,[[0,1,2],[0,2,3]],mat,col)
def tube(a,b,ra,rb,mat,col,n=6):
    a,b=np.array(a,float),np.array(b,float);d=b-a;d/=np.linalg.norm(d)+1e-9;q=np.cross(d,[0,0,1.]) if abs(d[2])<.95 else np.cross(d,[1.,0,0]);q/=np.linalg.norm(q);r=np.cross(d,q);t=np.linspace(0,2*np.pi,n,endpoint=False);p=[];nr=[]
    for c,rr in((a,ra),(b,rb)):
        for x in t: k=q*np.cos(x)+r*np.sin(x);p.append(c+k*rr);nr.append(k)
    f=[]
    for i in range(n): j=(i+1)%n;f+=[[i,j,n+j],[i,n+j,n+i]]
    add(p,f,mat,col,nr)
WH=(.80,.77,.70);MAR=(.30,.075,.055);RED=(.36,.10,.07);GOLD=(.95,.60,.16);WOOD=(.20,.125,.075);DK=(.03,.025,.022);SLATE=(.20,.205,.215)
def hip(o,a,L,W,z,rise,col,mat=5,over=1.0,ridge=.45):   # a low hipped roof that turns up at the corners
    o,u,n=fr(o,a);L=L/2+over;W=W/2+over;p=[];up=.10*W
    for s,t in((-1,-1),(0,-1),(1,-1),(1,0),(1,1),(0,1),(-1,1),(-1,0)): p.append([*(o+u*s*L+n*t*W),z+(up if s and t else 0)])
    rl=max(L-W*1.0,L*.12)
    for s in(-1,1): p.append([*(o+u*s*rl),z+rise])
    for s,t in((-1,-1),(1,-1),(1,1),(-1,1)): p.append([*(o+u*s*L*.60+n*t*W*.52+u*0),z+rise*.36])
    f=[[0,1,10],[1,2,11],[1,11,10],[10,11,9],[10,9,8],[2,3,11],[3,4,12],[3,12,11],[11,12,9],[4,5,12],[5,6,13],[5,13,12],[12,13,8],[12,8,9],[6,7,13],[7,0,10],[7,10,13],[13,10,8]];add(p,f,mat,col)
    q=[[*(o+u*s*(L-.15)+n*t*(W-.15)),z-.45] for s,t in((-1,-1),(1,-1),(1,1),(-1,1))]+[[*(o+u*s*(L)+n*t*(W)),z] for s,t in((-1,-1),(1,-1),(1,1),(-1,1))];add(q,[[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7],[0,2,1],[0,3,2]],4,WOOD)
    for s in(-1,1): tube([*(o+u*s*rl*.5),z+rise*.95],[*(o+u*s*rl*.5),z+rise+1.5],.28,.06,5,GOLD,6)
def hall(o,a,L,W,z,nf,roof=RED,top=None,plinth=True,fh=3.6,solid=True):
    """limewashed walls leaning in, a maroon band under the eaves, deep windows, a hipped roof"""
    o=np.array(o,float);H_=nf*fh+1.2;gz=float(np.min([z_(*(o+d)) for d in np.array([(-L/2,-W/2),(L/2,-W/2),(L/2,W/2),(-L/2,W/2)])@np.array([[np.cos(np.radians(a)),np.sin(np.radians(a))],[-np.sin(np.radians(a)),np.cos(np.radians(a))]])]))
    if plinth and gz<z-.3: tap(o,a,L+3+.16*(z-gz),W+3+.16*(z-gz),L+1.6,W+1.6,gz-2,z,1,(1.05,1.02,.95))
    k=1-.018*H_/W*4;L1,W1=L-.10*H_,W-.10*H_;tap(o,a,L,W,L1,W1,z-.5,z+H_,2,WH);b=H_-2.3;f=lambda q:1-(.10*q)/L
    tap(o,a,L-.10*b+.16,W-.10*b+.16,L-.10*(b+1.9)+.16,W-.10*(b+1.9)+.16,z+b,z+b+1.9,2,MAR)
    for side in(0,1,2,3):
        aa=a+90*side;LL,WW=(L,W) if side%2==0 else (W,L);n=max(1,int((LL-3)/3.6))
        for r in range(nf):
            zc=z+1.0+r*fh;ww=1.5 if r==nf-1 else .95;hh=2.0 if r==nf-1 else 1.35
            if r==0 and side in(0,2) : ww,hh=.7,1.0
            for i in range(n):
                s=(i-(n-1)/2)*3.6;t=-(WW/2-.05*(zc-z+hh/2))-.05
                quad(o,aa,s-ww/2-.22,s+ww/2+.22,t-.04,zc-.2,zc+hh+.28,4,WOOD);lit=rng.random()<.16;quad(o,aa,s-ww/2,s+ww/2,t-.10,zc,zc+hh,8 if lit else 0,(1.0,.62,.25) if lit else DK)
    hip(o,a,L1,W1,z+H_+.35,min(L1,W1)*.26,top or roof,over=1.9)
    if solid: SOL['box'].append([*o.tolist(),float(np.radians(a)),L,W,z+H_+3])
def stupa(o,s=1.):
    z=float(z_(*o))-.3;tap(o,0,7*s,7*s,6*s,6*s,z,z+1.5*s,2,WH);tap(o,0,5*s,5*s,4.6*s,4.6*s,z+1.5*s,z+2.6*s,2,WH);t=np.linspace(0,2*np.pi,20,endpoint=False);pr=[(2.0,2.6),(2.3,3.4),(2.2,4.4),(1.6,5.3),(.7,5.8)];p=[];n=[]
    for r,q in pr: p+=[[o[0]+r*s*np.cos(a),o[1]+r*s*np.sin(a),z+q*s] for a in t];n+=[[np.cos(a),np.sin(a),.3] for a in t]
    f=[[i*20+j,i*20+(j+1)%20,(i+1)*20+(j+1)%20] for i in range(4) for j in range(20)]+[[i*20+j,(i+1)*20+(j+1)%20,(i+1)*20+j] for i in range(4) for j in range(20)];add(p,f,2,WH,n);tap(o,0,1.5*s,1.5*s,1.5*s,1.5*s,z+5.6*s,z+6.4*s,2,WH);tube([*o,z+6.4*s],[*o,z+9.6*s],.55*s,.08*s,5,GOLD,8)
FC=[(.12,.22,.62),(.86,.86,.84),(.72,.10,.08),(.10,.40,.16),(.88,.66,.10)]
def flags(a,b,sag=.08,step=1.5,size=1.0,cable=True):
    a,b=np.array(a,float),np.array(b,float);L=np.linalg.norm(b-a);n=int(L/step);pt=lambda t:a+(b-a)*t-np.array([0,0,4*sag*L*t*(1-t)]);d=(b-a)/L
    for i in range(n):
        t=(i+.5)/n;c=pt(t);w=size*.42;sw=np.array([rng.uniform(-.3,.3),rng.uniform(-.3,.3),0])*size;p=[c-d*w,c+d*w,c+d*w+sw-np.array([0,0,size*1.05]),c-d*w+sw-np.array([0,0,size*1.05])];add(p,[[0,1,2],[0,2,3]],6,FC[i%5])
    if cable: k=np.linspace(0,1,24);[tube(pt(k[i]),pt(k[i+1]),.05,.05,4,(.12,.1,.08),4) for i in range(23)]
def bridge(a,b,sag=.05):
    a,b=np.array(a,float),np.array(b,float);L=np.linalg.norm(b-a);n=int(L/1.0);pt=lambda t,o=0,q=0:a+(b-a)*t-np.array([0,0,4*sag*L*t*(1-t)])+np.array([-d[1],d[0],0])*o+np.array([0,0,q]);d=(b-a)/L
    for i in range(n): c=pt((i+.5)/n);o=np.array([-d[1],d[0],0]);add([c-d*.42-o*1.1,c+d*.42-o*1.1,c+d*.42+o*1.1,c-d*.42+o*1.1],[[0,1,2],[0,2,3]],4,WOOD)
    k=np.linspace(0,1,40)
    for o in(-1.15,1.15):
        for q in(.0,1.3): [tube(pt(k[i],o,q),pt(k[i+1],o,q),.07,.07,4,(.16,.12,.08),4) for i in range(39)]
        for i in range(0,n,2): tube(pt(i/n,o),pt(i/n,o,1.3),.035,.035,4,(.16,.12,.08),3)
    flags(pt(0,1.2,1.4),pt(1,1.2,1.4),sag,1.6,.8,False)
def fall(pts,z0,z1,out,wid=None,seg=40):   # strands of water off a lip
    pts=np.array(pts,float);o=np.array(out,float);W=np.hypot(*(pts[-1]-pts[0]));e=(pts[-1]-pts[0])/W;q=np.linspace(0,1,len(pts));H_=z0-z1;p=[];f=[]
    if H_<9: return
    for i in range(int(W*9)):
        t0=rng.random();c=np.array([np.interp(t0,q,pts[:,0]),np.interp(t0,q,pts[:,1])]);v=rng.uniform(.5,1.7);w_=rng.uniform(.10,.34);zz=0.;dr=rng.normal(0,.05)
        while zz<H_:
            L=rng.uniform(1.5,6)
            if rng.random()<.80-.38*zz/H_:
                b=len(p)
                for a in(0,1): h_=min(zz+a*L,H_);x=c+o*(v*np.sqrt(h_*.20)+.3)+e*(dr*h_+.12*np.sin(h_*.7+i));k=w_*(1+h_*.03);p+=[[*(x-e*k/2),z0-h_],[*(x+e*k/2),z0-h_]]
                f+=[[b,b+1,b+3],[b,b+3,b+2]]
            zz+=L
    add(p,f,7,(1,1,1));return
    pts=np.array(pts,float);n=len(pts);p=[];f=[];o=np.array(out,float)
    for i in range(seg+1):
        t=i/seg;zz=z0+(z1-z0)*t;dx=1.2*np.sqrt(t*abs(z1-z0)*.16);sp=1+.10*t
        for j in range(n): c=pts.mean(0);q=c+(pts[j]-c)*sp+o*(dx+.25*np.sin(j*1.9+i*.5)*t);p.append([*q,zz])
    for i in range(seg):
        for j in range(n-1): a=i*n+j;f+=[[a,a+1,a+n+1],[a,a+n+1,a+n]]
    add(p,f,7,(1,1,1))

FALLS=[]
def sheet(starts,dirs,ground,z1,v0):      # the same fall as one cloth: columns along the brink, rows down it (each [x,y,z]), every column the path a drop takes
    S_=np.array(starts,float);D=np.array(dirs,float);D/=np.linalg.norm(D,axis=1,keepdims=True);W=float(np.hypot(*np.diff(S_[:,:2],axis=0).T).sum());q=np.linspace(0,1,len(S_));nc=max(4,int(W/.8));C_=[]
    for u in np.linspace(0,1,nc):
        x=np.array([np.interp(u,q,S_[:,k]) for k in range(2)]);z=float(np.interp(u,q,S_[:,2]));d=np.array([np.interp(u,q,D[:,k]) for k in range(2)]);d/=np.hypot(*d);vs=v0;vz=0.;pts=[(*x,z)]
        for _ in range(900):
            vz=min(vz+9.8*.05,24);x=x+d*vs*.05;z-=vz*.05
            if ground is not None:
                t=float(ground(*x))+.25
                if z<t and t<-15.5: break
                if z<t: vz=max((pts[-1][2]-t)/.05*.8,.6);z=t;vs=max(vs*.9,.9)
                else: vs*=.995
            pts.append((*x,z))
            if z<z1: break
        A=np.array(pts);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(A,axis=0),axis=1))];r=np.linspace(0,1,26)**1.35*s[-1];C_.append(np.c_[[np.interp(r,s,A[:,k]) for k in range(3)]].T.round(2).tolist())
    return dict(w=round(W,2),c=C_)
def water(starts,dirs,ground,z1,den=16,v0=2.0,seed=3,spread=.05,wd=(.10,.42),pulse=.55):   # falling water: every drop runs down whatever is under it and falls free where the rock drops away faster
    FALLS.append(sheet(starts,dirs,ground,z1,v0));g=np.random.default_rng(seed);S_=np.array(starts,float);D=np.array(dirs,float);D/=np.linalg.norm(D,axis=1,keepdims=True);W=float(np.hypot(*np.diff(S_[:,:2],axis=0).T).sum());q=np.linspace(0,1,len(S_));p=[];f=[];n=int(W*den);ph=g.uniform(0,9,8)
    for i in range(n):
        u=g.random();c=np.array([np.interp(u,q,S_[:,k]) for k in range(3)]);d=np.array([np.interp(u,q,D[:,k]) for k in range(2)]);d/=np.hypot(*d);e=np.array([-d[1],d[0]])
        thick=.5+.5*np.sin(u*W*.9+ph[0])*np.sin(u*W*.37+ph[1])
        if g.random()>.35+.75*thick: continue
        x=c[:2].copy();z=c[2];vs=v0*g.uniform(.7,1.35);vz=0.;pts=[(x[0],x[1],z)];dr=g.normal(0,spread)
        for _ in range(900):
            vz=min(vz+9.8*.05,24);x=x+d*vs*.05+e*dr*.05*(1+vz*.35);z-=vz*.05
            if ground is not None:
                t=float(ground(*x))+.18
                if z<t and t<-15.5: break
                if z<t: vz=max((pts[-1][2]-t)/.05*.8,.6);z=t;vs=max(vs*.9,.9)
                else: vs*=.995
            pts.append((x[0],x[1],z))
            if z<z1: break
        A=np.array(pts);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(A,axis=0),axis=1))];T=s[-1];a=-g.uniform(0,3)
        while a<T:
            k=max(a,0)/max(T,1);L=g.uniform(1.6,4.5)*(1+2.2*k);b_=min(a+L,T)
            if b_-max(a,0)>.5 and g.random()<.97-pulse*k:
                m=6;ss_=np.linspace(max(a,0),b_,m);w=g.uniform(*wd)*(1+1.5*k)*np.array([.12,.55,.85,1.,.8,.1]);w=w if a>0 else np.maximum(w,w.max()*.8*(np.arange(m)<4));y=np.c_[[np.interp(ss_,s,A[:,j]) for j in range(3)]].T;o=e*g.normal(0,.12);bb=len(p)
                for j in range(m): p+=[[y[j,0]+o[0]-e[0]*w[j]/2,y[j,1]+o[1]-e[1]*w[j]/2,y[j,2]],[y[j,0]+o[0]+e[0]*w[j]/2,y[j,1]+o[1]+e[1]*w[j]/2,y[j,2]]]
                for j in range(m-1): r=bb+2*j;f+=[[r,r+1,r+3],[r,r+3,r+2]]
            a+=L*g.uniform(.45,.9)
    if f: add(p,f,7,(1,1,1))
def drop_from(x,y,dx,dy,wid=3.,seed=1,den=12):   # a thread of water: starts at the crest above (x, y) and goes down the wall
    d=np.array([dx,dy],float);d/=np.hypot(*d);e=np.array([-d[1],d[0]]);st=[]
    for k in np.linspace(-wid/2,wid/2,6):
        o=np.array([x,y])+e*k;s=np.arange(-40,60,.5);zz=np.array([z_(*(o+d*q)) for q in s]);zz=np.convolve(np.pad(zz,2,'edge'),np.ones(5)/5,'valid');i=int(np.argmin(np.convolve(np.diff(zz),np.ones(8),'same')))
        while i>0 and zz[i-1]>zz[i]+.12: i-=1
        st.append([*(o+d*s[i]),zz[i]+.2])
    st=np.array(st);b=float(min(z_(*(np.array([x,y])+d*q)) for q in np.arange(0,55,1.)));water(st,[d]*len(st),z_,max(b+.6,-23),den,1.2,seed,.03,(.08,.30));print('thread from',st[:,2].round().tolist(),'to',round(b))
# ---------------- the vault: seven layers of an old arch, each one set further back than the last
def turn(k0):   # half a turn, into the bend it stands in
    for q in range(k0,len(P)): P[q][...,0]=-672-P[q][...,0];P[q][...,1]=-20-P[q][...,1];N[q][...,:2]*=-1
def vault():
    cx,zf=-187.,43.;K=7;n=96;th=np.linspace(-.16,np.pi+.16,n);g=np.random.default_rng(9);nz=g.random((64,64))
    def nn(a,b): a=np.asarray(a)%63;b=np.asarray(b)%63;i=a.astype(int);j=b.astype(int);u=a-i;v=b-j;return (nz[i,j]*(1-u)+nz[i+1,j]*u)*(1-v)+(nz[i,j+1]*(1-u)+nz[i+1,j+1]*u)*v-.5
    A=[57+6.6*i+(1.6 if i%2 else 0) for i in range(K+1)];B=[58+8.2*i+(2.2 if i%3==1 else 0) for i in range(K+1)];F=[474-6.2*i-(2.5 if i%2 else 0) for i in range(K+1)]
    def cur(i,y,sd,am=1.0):
        a,b=A[i],B[i];x=a*np.cos(th);z=b*np.sin(th)**.88 if 0 else b*np.sign(np.sin(th))*np.abs(np.sin(th))**.90;r=1+.022*2*nn(th*9+sd*3.1,np.full(n,y*.11+sd))*am+.05*nn(th*3+sd,np.full(n,1.+i*.7));return np.c_[cx+x*r+2.5*np.sin(z*.03+i),np.full(n,y),zf+z*r]
    TI=[(1.10,.96,.74),(.70,.71,.73),(1.18,1.02,.78),(.86,.80,.70),(1.12,.80,.56),(.74,.74,.74),(1.10,1.0,.84),(.92,.88,.80)]
    def strip(rows,col):
        q=np.array(rows);r=len(q);p=q.reshape(-1,3);f=[]
        for i in range(r-1):
            for j in range(n-1): a=i*n+j;f+=[[a,a+1,a+n+1],[a,a+n+1,a+n]]
        # smooth normals
        t=p[np.array(f)];fn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);vn=np.zeros_like(p);[np.add.at(vn,np.array(f)[:,k],fn) for k in range(3)];vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-9;add(p,f,1,col,vn)
    ys=np.r_[np.arange(F[0],600,4.)];strip([cur(0,y,1) for y in ys],TI[0])
    for i in range(1,K+1): strip([cur(i,y,i+1) for y in np.linspace(F[i],F[i-1],4)],TI[i])
    for i in range(K):
        a=cur(i,F[i],i+1);b=cur(i+1,F[i],i+2);rows=[]
        for t in np.linspace(0,1,5): q=a*(1-t)+b*t;q[:,1]+=1.1*2*nn(th*11+i*5,np.full(n,t*4+i))*(0<t<1);rows.append(q)
        strip(rows,TI[i+1] if i%2 else TI[i])
    # the mountain above and behind it
    a=cur(K,F[K],K+1);xs=a[:,0];NT=np.exp(-((xs+229)/8.5)**2);NW=np.exp(-((xs+229)/21)**2);top=192+7*np.sin(xs*.045+2.4)+14*2*nn(xs*.05+30,xs*0+3)*(1-NW)-.0035*(xs-cx)**2;top=top*(1-NW)+(top-13)*NW;top=top*(1-NT)+164*NT;rows=[a]
    for t in np.linspace(.12,1,12): q=a.copy();q[:,2]=a[:,2]*(1-t)+top*t;q[:,0]=a[:,0]*(1-.0*t);q[:,1]=(F[K]+9*t**2+3.6*2*nn(th*8,np.full(n,t*7)))*(1-NT*t)+(F[K]-3.5*t)*NT*t;rows.append(q)
    strip(rows,(1,1,1));e=rows[-1];rows=[e]
    for t in np.linspace(.08,1,14): q=e.copy();q[:,1]=e[:,1]+(612-e[:,1])*t;q[:,2]=e[:,2]+18*np.sin(t*2.4)-10*t+7*2*nn(xs*.07+9,np.full(n,t*9))*(1-NT)+NT*6*t;rows.append(q)
    strip(rows,(1,1,1));j=int(np.argmin(np.abs(xs+229)+1e3*(np.sin(th)<0)));SP.update(y=float(e[j,1]),z=float(e[j,2]),gy=[float(r[j,1]) for r in rows],gz=[float(r[j,2]) for r in rows]);SP['zb']=float(np.interp(SP['y']+44,SP['gy'],SP['gz']))+.3;print('spout',SP['y'],SP['z'],SP['zb'],'arch edge',a[j]);json.dump(dict(cx=cx,zf=zf,A=A,B=B,F=F),open('data/vault.json','w'))
SP={};k0=len(P);vault();turn(k0)
xs=np.linspace(-232.6,-225.6,9);water([[*RT(x,SP['y']-.6),SP['z']+.35+.03*(x+229)**2*.5] for x in xs],[(0,1.)]*9,None,42.4,22,2.4,7,.05,(.12,.46),.62);water([[*RT(x*.32-155.7,SP['y']+44),SP['zb']] for x in xs],[(0,1.)]*9,lambda x,y:np.interp(-20-y,SP['gy'],SP['gz']),SP['z']-1.5,16,1.6,8,.0,(.15,.45),.2)
for o,a,L,W,nf in((RT(-187,528),180,50,13,3),(RT(-231,517),194,24,12,2),(RT(-143,518),166,24,12,2)): hall(o,a,L,W,float(z_(*o))+1.2,nf,MAR,top=GOLD if L>40 else None)
# ---------------- the monastery, in the closed end of its valley
c9=21.7
MB=[((104,-517),0,46,19,26,4,GOLD),((66,-520),8,22,15,27,3,None),((143,-519),-8,22,15,27,3,None),((84,-549),4,30,15,44,3,None),((128,-552),-5,28,15,46,3,None),((104,-580),0,34,15,62,3,GOLD),((62,-556),22,18,12,48,2,None),((152,-560),-22,18,12,52,2,None),((140,-585),-14,16,11,72,2,None),((72,-586),14,17,11,70,2,None),((104,-606),0,22,12,84,2,GOLD),
((38,-470),84,18,11,42,2,None),((37,-440),86,14,10,52,2,None),((168,-476),-84,19,11,44,2,None),((171,-446),-86,15,10,56,2,None),((174,-505),-80,16,11,62,3,None),((34,-505),80,16,11,60,3,None)]
for o,a,L,W,z,nf,tp in MB: hall(o,a,L,W,z,nf,RED if L>20 else MAR,top=tp)
# court wall and its gate
def wall(a,b,z,ht=2.2,th=1.1):
    a,b=np.array(a,float),np.array(b,float);L=np.hypot(*(b-a));ang=np.degrees(np.arctan2(*(b-a)[::-1]));o=(a+b)/2;tap(o,ang,L,th,L,th*.8,z-3,z+ht,2,WH);tap(o,ang,L+.5,th+.7,L+.5,.3,z+ht,z+ht+.55,5,MAR);SOL['box'].append([*o.tolist(),float(np.radians(ang)),float(L),th,z+ht+.5])
for a,b in(((66,-410),(66,-484)),((66,-484),(146,-484)),((146,-484),(146,-410)),((66,-410),(76,-410)),((136,-410),(146,-410))): wall(a,b,c9)
for x in(76,136): tap((x,-410),0,3.4,3.4,3,3,c9-2,c9+5,2,WH);hip((x,-410),0,3,3,c9+5.2,1.6,RED,over=.9)
def rock(o,r,s,z=None,col=(1,1,1),mat=1):
    g=np.random.default_rng(s);a=np.linspace(0,2*np.pi,14,endpoint=False);b=np.linspace(-.35,np.pi/2,7);p=[]
    k=g.normal(0,1,(4,3));
    for v in b:
        for u in a: d=np.array([np.cos(v)*np.cos(u),np.cos(v)*np.sin(u),np.sin(v)]);q=1+.16*np.sin(k@d*2.2).sum()*.6;p.append(np.array([*o,z if z is not None else float(z_(*o))])+d*np.array(r)*q)
    f=[]
    for i in range(6):
        for j in range(14): A,B_=i*14+j,i*14+(j+1)%14;f+=[[A,B_,B_+14],[A,B_+14,A+14]]
    p=np.array(p);f=np.array(f);t=p[f];fn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);vn=np.zeros_like(p);[np.add.at(vn,f[:,q],fn) for q in range(3)];vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-9;fl=(fn/ (np.linalg.norm(fn,axis=1,keepdims=True)+1e-9))[:,None]*.6+vn[f]*.4;add(p,f,mat,col);N[-1]=fl.astype(np.float32)
for i,(x,y,r) in enumerate(((80,-441,2.0),(81,-468,2.6),(104,-470,1.7),(128,-469,2.2),(131,-427,1.7))): rock((x,y),(r*.85,r*.7,r*1.15),i+3,c9-.5);rock((x+r*.9,y+r*.5),(r*.45,r*.4,r*.5),i+13,c9-.5)
# river stones
g=np.random.default_rng(3);L=np.array(RIVER,float);n=0
while n<130:
    i=g.integers(1,len(L)-1);t=g.random();q=L[i]*(1-t)+L[i+1]*t+g.normal(0,7,2)
    if q[0]>610 or abs(q[1])>70: continue
    k=KIND[ij(*q)]
    if k in(4,5): r=g.uniform(.5,2.0)*(1.4 if g.random()<.15 else 1);rock(q,(r,r*g.uniform(.6,1),r*g.uniform(.5,.9)),200+n,float(z_(*q))-.2*r);n+=1
# falls: both arms of the river over the lip, and threads down the walls
for ya,yb,sd in((-36,-14,21),(27,42,22)):
    st=[];xs_=np.arange(590,626,.5)
    for y in np.arange(ya,yb,.5):
        kk=KIND[ij(xs_,np.full(len(xs_),y))]==4
        if kk.any():
            i=np.where(kk)[0][-1];x_=xs_[i]
            if float(z_(x_+4.5,y))<-8: st.append([x_-1.0,y,float(z_(x_-1.0,y))+.1])
    st=np.array(st);md=np.median(st[:,0]);st=st[np.abs(st[:,0]-md)<7];t=np.gradient(np.convolve(np.pad(st[:,0],4,'edge'),np.ones(9)/9,'valid'),st[:,1]);water(st,np.c_[np.ones(len(st)),np.clip(-t*.5,-.45,.45)],z_,-24,34,2.6,sd,.05,(.14,.52),.42);print('lip',len(st),st[:,0].min(),st[:,0].max())
for k,a in enumerate(((-78,470,1,.1),(300,520,-1,0),(-622,190,1,0),(214,-430,-1,.2),(-60,-250,-1,0),(520,300,-1,0),(-330,-230,1,0))): drop_from(*a,seed=30+k)
# houses, shrines, flags, bridges
for o,a,L_,W_,nf in(((-446,534),-20,24,13,3),((-478,520),10,15,10,2),((-428,560),-34,13,9,2),((-470,470),30,11,8,1),((-505,300),12,12,9,2),((-528,272),-10,14,9,2),((-500,240),30,10,8,1),((-560,230),0,12,9,2),((6,648),8,16,10,2),((-14,618),-20,12,9,1),((236,605),20,14,9,2),((-190,470),0,18,11,2),((-150,440),20,12,9,2),((-224,452),-14,11,8,1),((-196,520),4,14,9,2),((350,150),80,11,8,1),((455,190),-80,12,8,2)): hall(o,a,L_,W_,float(z_(*o))+.6,nf,SLATE if L_<20 else RED,top=GOLD if L_>20 else None)
for o,s in(((-190,-46),0),((-372,286),1.1),((152,60),1.),((512,-62),1.),((-146,-420),1.2),((597,503),1.),((-226,-424),.9),(RT(-238,398),.9),(RT(-137,398),.9)):
    if s: stupa(o,s)
def pole(o,H_=9): z=float(z_(*o));tube([*o,z-.5],[*o,z+H_],.12,.06,4,WOOD,6);return [*o,z+H_]
flags(pole((-354,326),15),pole((-300,262),15),.035,1.7,1.2)
def onwall(x,y,dx,dy,z):
    for s in np.arange(0,60,.5):
        if z_(x+dx*s,y+dy*s)>z: return [x+dx*s,y+dy*s,z]
    return [x+dx*60,y+dy*60,z]
for x,z in((-328,46),(-322,58),(-40,52),(-34,40),(252,50),(545,58)): flags(onwall(x,10,0,1,z),onwall(x+4,-10,0,-1,z-3),.10,1.9,1.3)
bridge(onwall(-340,8,0,1,74),onwall(-336,-8,0,-1,72));bridge(onwall(244,0,0,1,66),onwall(238,0,0,-1,66))
for x,y in((562,8),): pass
# plank bridges for walking on to the island
H_=json.load(open('data/holes.json'))
for hh in H_:
    p=hh['flag'];z=float(z_(*p));tube([*p,z-.1],[*p,z+3.3],.045,.035,2,(.9,.9,.86),6);u=np.array([.83,-.56,0]);t=np.array([*p,z+3.25]);add([t,t+u*1.35-np.array([0,0,.30]),t-np.array([0,0,.95])],[[0,1,2]],6,(.80,.07,.05))
    for i,tt in enumerate(hh['tees']):
        a=np.array((hh['routes'][0] if hh['routes'] else hh['line'])[1] if hh['n']!=7 else (-186,-300))-np.array(tt);a=a/np.hypot(*a);v=np.array([-a[1],a[0]]);c=[(.75,.12,.08),(.92,.92,.9),(.90,.65,.12),(.12,.26,.6)][i]
        for s in(-2.6,2.6): q=np.array(tt)+v*s+a*2.2;tap(q,0,.2,.2,.16,.16,float(z_(*q))-.05,float(z_(*q))+.2,0,c)
# ---------------- plants
def tmpl(seed,near):
    g=np.random.default_rng(seed);p=[];c=[];mt=[];n=[]
    H=10.;lean=g.uniform(-.22,.22,2);k=[np.array([0,0,-.6])];
    for i in range(1,6): t=i/5;k.append(np.array([lean[0]*H*t**1.4+g.normal(0,.28),lean[1]*H*t**1.4+g.normal(0,.28),H*.92*t]))
    def seg_(a,b,ra,rb,m):
        d=b-a;d/=np.linalg.norm(d);q=np.cross(d,[.3,.9,.1]);q/=np.linalg.norm(q);r=np.cross(d,q);an=np.linspace(0,2*np.pi,m,endpoint=False)
        for i in range(m):
            x,y=an[i],an[(i+1)%m];A,B=q*np.cos(x)+r*np.sin(x),q*np.cos(y)+r*np.sin(y);p.extend([[a+A*ra,a+B*ra,b+B*rb],[a+A*ra,b+B*rb,b+A*rb]]);c.extend([(.19,.125,.085)]*2);mt.extend([4,4]);n.extend([[A,B,B],[A,B,A]])
    m=5 if near else 3
    if near: [seg_(k[i],k[i+1],.30*(1-i/6.5),.30*(1-(i+1)/6.5),m) for i in range(5)]
    else: seg_(k[0],k[-1],.34,.12,3)
    np_=g.integers(7,11) if near else 6
    for j in range(np_):
        t=.36+.64*(j+.4*g.random())/np_;i=min(int(t*5),4);b=k[i]+(k[i+1]-k[i])*(t*5-i);an=j*2.4+g.uniform(-.5,.5);L=(3.5*(1.16-t)+1.1)*g.uniform(.8,1.2) if t<.93 else .3;e=b+np.array([np.cos(an)*L,np.sin(an)*L,g.uniform(.1,.7)])
        if near and L>.5: seg_(b,e,.10,.04,3)
        ce=(b*.25+e*.75);rx=(2.3*(1.25-t)+.8)*g.uniform(.85,1.2);q=70 if near else 9;sz=.62 if near else 1.75
        for _ in range(q):
            v=g.normal(size=3);v/=np.linalg.norm(v);v[2]=abs(v[2])*.9-.18;o=ce+v*np.array([rx,rx,.62])*g.uniform(.55,1.)**.5;a=g.normal(size=3);a[2]*=.35;a/=np.linalg.norm(a);b2=np.cross(a,[0,0,1.])+g.normal(0,.25,3);s=sz*g.uniform(.7,1.3);p.append([o-a*s*.5-b2*s*.35,o+a*s*.5-b2*s*.3,o+b2*s*.5]);sh=.62+.55*np.clip(v[2]+.2,0,1);gr=g.uniform(.8,1.2);c.append((.085*sh*gr,.138*sh*gr,.050*sh));mt.append(3);nn=v*np.array([.6,.6,1])+np.array([0,0,.35]);nn/=np.linalg.norm(nn);n.append([nn]*3)
    return np.array(p,np.float32),np.array(n,np.float32),np.array(c,np.float32),np.array(mt,np.uint8)
def bush(seed,q,sz):
    g=np.random.default_rng(seed);p=[];n=[];c=[]
    for _ in range(q): v=g.normal(size=3);v/=np.linalg.norm(v);v[2]=abs(v[2]);o=v*np.array([1.,1.,.8])*g.uniform(.6,1.);a=g.normal(size=3);a/=np.linalg.norm(a);b=np.cross(a,v);s=sz*g.uniform(.7,1.3);p.append([o-a*s*.5,o+a*s*.5,o+b*s*.8]);n.append([v]*3);sh=.55+.6*v[2];k=g.uniform(.8,1.25);c.append((.085*sh*k,.135*sh*k,.038*sh))
    return np.array(p,np.float32),np.array(n,np.float32),np.array(c,np.float32),np.full(q,3,np.uint8)
def inst(T,x,y,z,s,rot,tint):
    p,n,c,mt=T;k=len(x)
    if not k: return
    co,si=np.cos(rot),np.sin(rot);Rm=np.zeros((k,3,3),np.float32);Rm[:,0,0]=co;Rm[:,0,1]=-si;Rm[:,1,0]=si;Rm[:,1,1]=co;Rm[:,2,2]=1
    q=np.einsum('kij,tvj->ktvi',Rm*s[:,None,None],p)+np.c_[x,y,z][:,None,None,:];nn=np.einsum('kij,tvj->ktvi',Rm,n);P.append(q.reshape(-1,3,3).astype(np.float32));N.append(nn.reshape(-1,3,3).astype(np.float32));C.append((c[None]*tint[:,None]).reshape(-1,3).astype(np.float32));M.append(np.tile(mt,k))
import cv2
Zs=np.asarray(Z[::4,::4]);gx=cv2.Sobel(Zs,cv2.CV_32F,1,0,ksize=3)/16;gy=cv2.Sobel(Zs,cv2.CV_32F,0,1,ksize=3)/16;SLP=np.hypot(gx,gy);gm=np.max(np.asarray(MASK[::4,::4]),2)/100.
from spec import TIPS
line=np.ones(Zs.shape,np.uint8)
for hh in H_:
    for rt in [hh['line']]+(hh['routes'] or [])+[[t,(hh['line'][1] if hh['n']!=7 else [-186,-388])] for t in hh['tees']+[list(TIPS[hh['n']])]]: cv2.polylines(line,[np.array([[(q[0]-x0)/2,(q[1]-y0)/2] for q in rt]).round().astype(np.int32)],False,0,1)
for bx in SOL['box']: cv2.circle(line,(int((bx[0]-x0)/2),int((bx[1]-y0)/2)),int(max(bx[3],bx[4])*.25),0,-1)
DL=cv2.distanceTransform(line,cv2.DIST_L2,5)*2;KS=np.asarray(KIND[::4,::4]);DW=cv2.distanceTransform(((KS!=4)|(Zs<2)).astype(np.uint8),cv2.DIST_L2,5)*2;lo=np.random.default_rng(2).random((48,48)).astype(np.float32);DN=cv2.resize(lo,Zs.shape[::-1],interpolation=cv2.INTER_CUBIC);cr=Zs-cv2.blur(Zs,(41,41))
def scatter(n,cond,seed):
    g=np.random.default_rng(seed);x=g.uniform(x0+6,x0+w*R-6,n);y=g.uniform(y0+6,y0+h*R-6,n);i=((y-y0)/2).astype(int);j=((x-x0)/2).astype(int);k=cond(i,j,g.random(n));return x[k],y[k],i[k],j[k],g
hs=[(o,) for o in ()]
def pcond(i,j,u):
    sl=SLP[i,j];top=(cr[i,j]>14);d=np.where(top,.62,.10+.75*np.clip(DN[i,j]*1.7-.55,0,1))*(sl<1.25);d=np.where((gm[i,j]>-60)&(DL[i,j]<48),d*.55,d);d=np.where(DW[i,j]<16,d*.10,d);return (u<d)&(KS[i,j]==0)&(gm[i,j]<-9)&(DL[i,j]>17)&(Zs[i,j]>-12)
PL0=len(P);PLANT={}      # plants from here on: traced for light, but drawn in the game as copies, from data/plants.json
x,y,i,j,g=scatter(95000,pcond,21);dl=np.minimum(DL[i,j],400);nr=dl<95;s=g.uniform(.55,1.25,len(x))*np.where(cr[i,j]>14,.85,1.1);s=np.where(dl<30,s*.72,s);zz=z_(x,y)-.25;rot=g.uniform(0,6.28,len(x));tint=g.uniform(.8,1.25,len(x))[:,None]*np.array([1,1,1.]);tid=g.integers(0,6,len(x))
for k in range(6):
    for near in(True,False): q=(tid==k)&(nr==near);inst(tmpl(40+k,near),x[q],y[q],zz[q],s[q],rot[q],tint[q])
print('pines',len(x),'near',int(nr.sum()));PLANT['pine']=[x,y,zz,rot,s*10,s*10,tid,tint[:,0]]
# pines leaning off the faces and scrub on every ledge
def ccond(i,j,u): return (u<.05)&(KS[i,j]<=1)&(SLP[i,j]>1.4)&(gm[i,j]<-10)&(DL[i,j]>17)&(Zs[i,j]>-8)
x,y,i,j,g=scatter(170000,ccond,22);s=g.uniform(.28,.62,len(x));zz=z_(x,y)-.3;tid=g.integers(0,6,len(x));rot=g.uniform(0,6.28,len(x));[inst(tmpl(40+k,False),x[tid==k],y[tid==k],zz[tid==k],s[tid==k],rot[tid==k],np.full(((tid==k).sum(),1),1.05)) for k in range(6)];PLANT['face']=[x,y,zz,rot,s*10,s*10,tid,np.ones(len(x))];print('face pines',len(x))
def bcond(i,j,u): d=np.where(SLP[i,j]>1.0,.34,.10+.35*np.clip(DN[j%DN.shape[0],i%DN.shape[1]]*1.6-.5,0,1));d=np.where(DW[i,j]<14,d*.3,d);return (u<d)&(KS[i,j]<=1)&(gm[i,j]<-7)&(DL[i,j]>10)&(Zs[i,j]>-14)
x,y,i,j,g=scatter(330000,bcond,23);nr=DL[i,j]<60;s=g.uniform(.6,1.9,len(x))*np.where(SLP[i,j]>1,1.25,1);s=np.where(DL[i,j]<26,s*.6,s);zz=z_(x,y)-.15*s;tid=g.integers(0,4,len(x));tint=np.where(g.random(len(x))[:,None]<.10,np.array([[1.9,1.25,.7]]),np.array([[1.,1.,1.]]))*g.uniform(.7,1.35,len(x))[:,None]
rot=g.uniform(0,6.28,len(x));PLANT['bush']=[x,y,zz,rot,s,s,(tint[:,0]>tint[:,1]*1.1).astype(int),tint[:,1]]
for k in range(4):
    for near in(True,False): q=(tid==k)&(nr==near);inst(bush(60+k,46 if near else 13,.55 if near else 1.0),x[q],y[q],zz[q],s[q],rot[q],tint[q])
print('bushes',len(x))
NPL=sum(len(q) for q in P[:PL0]);json.dump({k:np.stack([np.asarray(v,float) for v in V],1).round(4).tolist() for k,V in PLANT.items()},open('data/plants.json','w'));json.dump(dict(n=NPL,falls=FALLS),open('data/count.json','w'))
P=np.concatenate(P);N=np.concatenate(N);C=np.concatenate(C);M=np.concatenate(M);print('tris',len(P));np.savez('data/tris.npz',P=P,N=N,C=C,M=M);json.dump(SOL,open('data/solids.json','w'))
